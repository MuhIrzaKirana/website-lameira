import { database, type TxClient } from '../db/database.js'
import { conflict, notFound } from '../lib/httpError.js'
import { toIso } from '../lib/text.js'
import { gearRegistry } from './gearRegistry.js'
import { mediaApi } from '../media/mediaApi.js'
import type { GearDetail, GearImage, GearInput, GearQuery, GearSummary } from '../interface/index.js'

/**
 * Available stock (PRD §4.3):
 *   total_stock − Σ quantity of 'booked'/'active' rentals whose window overlaps the request,
 *   where a rental keeps occupying the unit until return_at + cleaning_buffer_hours.
 * Consumables ('beli') are reserved while 'booked' and deducted from total_stock when the order goes 'active'.
 * $1 = requested pickup, $2 = requested return, $3 = rental id to ignore (re-validation of an existing order).
 */
const AVAILABLE_STOCK_SQL = `
  GREATEST(p.total_stock - COALESCE((
    SELECT SUM(ri.quantity)
    FROM rental_items ri
    JOIN rentals r ON r.id = ri.rental_id
    WHERE ri.product_id = p.id
      AND r.status IN ('booked', 'active')
      AND ($3::uuid IS NULL OR r.id <> $3::uuid)
      AND (
        (p.transaction_type = 'sewa'
          AND r.pickup_at < $2::timestamptz
          AND r.return_at + make_interval(hours => p.cleaning_buffer_hours) > $1::timestamptz)
        OR (p.transaction_type = 'beli' AND r.status = 'booked')
      )
  ), 0), 0)::int`

const SUMMARY_COLUMNS = `
  p.id, p.sku, p.name, p.slug, p.category_id, c.slug AS category_slug, c.name_id AS category_name_id,
  c.name_en AS category_name_en, p.transaction_type, p.price, p.total_stock, p.cleaning_buffer_hours,
  p.short_spec, p.is_featured, p.is_active,
  (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
     ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.created_at ASC LIMIT 1) AS primary_image_url,
  ${AVAILABLE_STOCK_SQL} AS available_stock`

export const gearApi = new class GearApi {
  async list(query: GearQuery): Promise<GearSummary[]> {
    const window = gearRegistry.resolveWindow(query.pickupAt, query.returnAt)
    const params: unknown[] = [window.pickup.toISOString(), window.returnAt.toISOString(), null]
    const where: string[] = []

    if (!query.includeInactive) where.push('p.is_active = TRUE')
    if (query.category) {
      params.push(query.category)
      where.push(`c.slug = $${params.length}`)
    }
    if (query.type) {
      params.push(query.type)
      where.push(`p.transaction_type = $${params.length}`)
    }
    if (query.featured) where.push('p.is_featured = TRUE')
    if (query.search) {
      params.push(`%${query.search}%`)
      where.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length} OR p.short_spec ILIKE $${params.length})`)
    }

    const rows = await database.query<GearRow>(
      `SELECT ${SUMMARY_COLUMNS}
       FROM products p JOIN categories c ON c.id = p.category_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY c.sort_order, p.is_featured DESC, p.name`,
      params,
    )
    return rows.map(mapSummary)
  }

  async detail(idOrSlug: string, window?: { pickupAt?: string; returnAt?: string }): Promise<GearDetail> {
    const range = gearRegistry.resolveWindow(window?.pickupAt, window?.returnAt)
    const column = UUID_PATTERN.test(idOrSlug) ? 'p.id = $4::uuid' : 'p.slug = $4'
    const row = await database.one<GearDetailRow>(
      `SELECT ${SUMMARY_COLUMNS}, p.description, p.included_items, p.replacement_cost, p.created_at, p.updated_at
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE ${column}`,
      [range.pickup.toISOString(), range.returnAt.toISOString(), null, idOrSlug],
    )
    if (!row) throw notFound('Alat tidak ditemukan')

    return {
      ...mapSummary(row),
      description: row.description,
      includedItems: row.included_items,
      replacementCost: Number(row.replacement_cost),
      createdAt: toIso(row.created_at),
      updatedAt: toIso(row.updated_at),
      images: await mediaApi.listForProduct(row.id),
    }
  }

  /** Locks the product rows and returns their stock snapshot for the window (used inside booking transactions) */
  async lockAvailability(
    tx: TxClient,
    productIds: string[],
    pickup: Date,
    returnAt: Date,
    excludeRentalId: string | null = null,
  ): Promise<Map<string, StockSnapshot>> {
    if (productIds.length === 0) return new Map()
    await tx.query('SELECT id FROM products WHERE id = ANY($1::uuid[]) FOR UPDATE', [productIds])
    const rows = await tx.query<StockRow>(
      `SELECT p.id, p.name, p.sku, p.transaction_type, p.price, p.is_active, ${AVAILABLE_STOCK_SQL} AS available_stock
       FROM products p WHERE p.id = ANY($4::uuid[])`,
      [pickup.toISOString(), returnAt.toISOString(), excludeRentalId, productIds],
    )
    return new Map(
      rows.map((row) => [
        row.id,
        {
          id: row.id,
          name: row.name,
          sku: row.sku,
          transactionType: row.transaction_type,
          price: Number(row.price),
          isActive: row.is_active,
          availableStock: Number(row.available_stock),
        },
      ]),
    )
  }

  async create(input: GearInput): Promise<GearDetail> {
    await gearRegistry.assertCategory(input.categoryId)
    await this.assertUnique(input.sku, input.slug!)
    const row = await database.one<{ id: string }>(
      `INSERT INTO products (category_id, sku, name, slug, transaction_type, price, total_stock, cleaning_buffer_hours,
         short_spec, description, included_items, replacement_cost, is_featured, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id`,
      [
        input.categoryId,
        input.sku,
        input.name,
        input.slug,
        input.transactionType,
        input.price,
        input.totalStock,
        input.cleaningBufferHours,
        input.shortSpec,
        input.description ?? null,
        input.includedItems ?? null,
        input.replacementCost ?? 0,
        input.isFeatured ?? false,
        input.isActive ?? true,
      ],
    )
    gearRegistry.invalidate()
    return this.detail(row!.id)
  }

  async update(id: string, input: Partial<GearInput>): Promise<GearDetail> {
    const existing = await database.one<{ id: string }>('SELECT id FROM products WHERE id = $1::uuid', [id])
    if (!existing) throw notFound('Alat tidak ditemukan')
    if (input.categoryId !== undefined) await gearRegistry.assertCategory(input.categoryId)
    if (input.sku || input.slug) await this.assertUnique(input.sku ?? null, input.slug ?? null, id)

    const sets: string[] = []
    const params: unknown[] = []
    for (const [key, column] of Object.entries(COLUMN_MAP)) {
      const value = input[key as keyof GearInput]
      if (value === undefined) continue
      params.push(value)
      sets.push(`${column} = $${params.length}`)
    }
    if (sets.length === 0) return this.detail(id)

    params.push(id)
    await database.query(
      `UPDATE products SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${params.length}::uuid`,
      params,
    )
    gearRegistry.invalidate()
    return this.detail(id)
  }

  /** Hard delete when the gear never appeared in an order; otherwise ask the admin to deactivate it */
  async remove(id: string): Promise<void> {
    const usage = await database.one<{ count: number }>(
      'SELECT COUNT(*)::int AS count FROM rental_items WHERE product_id = $1::uuid',
      [id],
    )
    if (usage && usage.count > 0) {
      throw conflict('Alat ini sudah tercatat di riwayat pesanan. Nonaktifkan saja agar riwayat tetap utuh.')
    }
    const images = await mediaApi.listForProduct(id)
    const deleted = await database.query('DELETE FROM products WHERE id = $1::uuid RETURNING id', [id])
    if (deleted.length === 0) throw notFound('Alat tidak ditemukan')
    await mediaApi.deleteFiles(images.map((image: GearImage) => image.storageKey))
    gearRegistry.invalidate()
  }

  private async assertUnique(sku: string | null, slug: string | null, ignoreId?: string) {
    const clash = await database.one<{ sku: string; slug: string }>(
      `SELECT sku, slug FROM products
       WHERE (sku = $1 OR slug = $2) AND ($3::uuid IS NULL OR id <> $3::uuid) LIMIT 1`,
      [sku, slug, ignoreId ?? null],
    )
    if (!clash) return
    throw conflict(clash.sku === sku ? `SKU ${sku} sudah dipakai` : `Slug ${slug} sudah dipakai`)
  }
}()

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const COLUMN_MAP: Record<keyof GearInput, string> = {
  categoryId: 'category_id',
  sku: 'sku',
  name: 'name',
  slug: 'slug',
  transactionType: 'transaction_type',
  price: 'price',
  totalStock: 'total_stock',
  cleaningBufferHours: 'cleaning_buffer_hours',
  shortSpec: 'short_spec',
  description: 'description',
  includedItems: 'included_items',
  replacementCost: 'replacement_cost',
  isFeatured: 'is_featured',
  isActive: 'is_active',
}

function mapSummary(row: GearRow): GearSummary {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    categoryId: row.category_id,
    categorySlug: row.category_slug,
    categoryNameId: row.category_name_id,
    categoryNameEn: row.category_name_en,
    transactionType: row.transaction_type,
    price: Number(row.price),
    totalStock: row.total_stock,
    availableStock: Number(row.available_stock),
    cleaningBufferHours: row.cleaning_buffer_hours,
    shortSpec: row.short_spec,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    primaryImageUrl: row.primary_image_url,
  }
}

interface GearRow {
  id: string
  sku: string
  name: string
  slug: string
  category_id: number
  category_slug: string
  category_name_id: string
  category_name_en: string
  transaction_type: 'sewa' | 'beli'
  price: number
  total_stock: number
  available_stock: number
  cleaning_buffer_hours: number
  short_spec: string
  is_featured: boolean
  is_active: boolean
  primary_image_url: string | null
}

interface GearDetailRow extends GearRow {
  description: string | null
  included_items: string | null
  replacement_cost: number
  created_at: Date
  updated_at: Date
}

interface StockRow {
  id: string
  name: string
  sku: string
  transaction_type: 'sewa' | 'beli'
  price: number
  is_active: boolean
  available_stock: number
}

export interface StockSnapshot {
  id: string
  name: string
  sku: string
  transactionType: 'sewa' | 'beli'
  price: number
  isActive: boolean
  availableStock: number
}
