import { z } from 'zod'
import { storeConfig } from '../config/storeConfig.js'
import { database } from '../db/database.js'
import { badRequest } from '../lib/httpError.js'
import { slugify } from '../lib/text.js'
import { parseWith } from '../lib/validate.js'
import type { Category, GearInput, GearQuery } from '../interface/index.js'

const CATEGORY_TTL_MS = 5 * 60 * 1000

/**
 * Gear registry: validation of catalog inputs, rental window resolution and an in-memory category cache.
 */
export const gearRegistry = new class GearRegistry {
  private categoryCache: { value: Category[]; expiresAt: number } | null = null

  async categories(): Promise<Category[]> {
    if (this.categoryCache && this.categoryCache.expiresAt > Date.now()) return this.categoryCache.value
    const rows = await database.query<CategoryRow>(
      `SELECT c.id, c.slug, c.name_id, c.name_en, c.sort_order,
              (SELECT COUNT(*)::int FROM products p WHERE p.category_id = c.id AND p.is_active) AS product_count
       FROM categories c ORDER BY c.sort_order, c.id`,
    )
    const value = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      nameId: row.name_id,
      nameEn: row.name_en,
      sortOrder: row.sort_order,
      productCount: row.product_count,
    }))
    this.categoryCache = { value, expiresAt: Date.now() + CATEGORY_TTL_MS }
    return value
  }

  async assertCategory(categoryId: number) {
    const categories = await this.categories()
    if (categories.some((c) => c.id === categoryId)) return
    throw badRequest(`Kategori #${categoryId} tidak dikenal`)
  }

  invalidate() {
    this.categoryCache = null
  }

  parseQuery(raw: Record<string, unknown>): GearQuery {
    return parseWith(querySchema, raw)
  }

  parseInput(raw: unknown): GearInput {
    const input = parseWith(inputSchema, raw)
    return { ...input, slug: input.slug ? slugify(input.slug) : slugify(input.name) }
  }

  parsePartialInput(raw: unknown): Partial<GearInput> {
    const input = parseWith(inputSchema.partial(), raw)
    if (input.slug) input.slug = slugify(input.slug)
    return input
  }

  /**
   * Resolves the requested rental window. Without explicit dates the catalog shows availability
   * for the next 24 hours starting now.
   */
  resolveWindow(pickupAt?: string, returnAt?: string): RentalWindow {
    const pickup = pickupAt ? new Date(pickupAt) : new Date()
    const back = returnAt
      ? new Date(returnAt)
      : new Date(pickup.getTime() + storeConfig.rental.hoursPerRentalDay * 3600 * 1000)
    if (Number.isNaN(pickup.getTime()) || Number.isNaN(back.getTime())) throw badRequest('Format tanggal tidak valid')
    if (back <= pickup) throw badRequest('Tanggal kembali harus setelah tanggal ambil')
    return { pickup, returnAt: back }
  }
}()

const isoDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'harus berupa tanggal ISO yang valid')

const booleanFlag = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((value) => value === true || value === 'true' || value === '1')

const querySchema = z.object({
  pickupAt: isoDate.optional(),
  returnAt: isoDate.optional(),
  category: z.string().trim().max(50).optional(),
  search: z.string().trim().max(80).optional(),
  type: z.enum(['sewa', 'beli']).optional(),
  featured: booleanFlag.optional(),
  includeInactive: booleanFlag.optional(),
})

const nullableText = (max?: number) =>
  z
    .string()
    .trim()
    .max(max ?? 5000)
    .nullish()
    .transform((value) => (value ? value : null))

const inputSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  sku: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().max(170).optional(),
  transactionType: z.enum(['sewa', 'beli']),
  price: z.coerce.number().min(0).max(1_000_000_000),
  totalStock: z.coerce.number().int().min(0).max(100_000),
  cleaningBufferHours: z.coerce.number().int().min(0).max(24 * 14),
  shortSpec: z.string().trim().min(2).max(255),
  description: nullableText(),
  includedItems: nullableText(),
  replacementCost: z.coerce.number().min(0).max(1_000_000_000).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
})

interface CategoryRow {
  id: number
  slug: string
  name_id: string
  name_en: string
  sort_order: number
  product_count: number
}

export interface RentalWindow {
  pickup: Date
  returnAt: Date
}
