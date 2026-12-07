import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { del, put } from '@vercel/blob'
import sharp from 'sharp'
import { storeConfig } from '../config/storeConfig.js'
import { database } from '../db/database.js'
import { badRequest, notFound } from '../lib/httpError.js'
import { toIso } from '../lib/text.js'
import type { GearImage } from '../interface/index.js'

const { media } = storeConfig
const gearDir = path.join(media.uploadRootDir, media.gearSubDir)

/**
 * Media pipeline (PRD §5.1): validate → fit inside 800×600 (4:3) without losing the source photo → WebP q82 → store → record in product_images.
 */
export const mediaApi = new class MediaApi {
  async ensureStorage() {
    if (process.env.VERCEL || this.usesBlobStorage()) return
    await fs.mkdir(gearDir, { recursive: true })
  }

  async listForProduct(productId: string): Promise<GearImage[]> {
    const rows = await database.query<ImageRow>(
      `SELECT * FROM product_images WHERE product_id = $1::uuid
       ORDER BY is_primary DESC, sort_order ASC, created_at ASC`,
      [productId],
    )
    return rows.map(mapImage)
  }

  async upload(productId: string, files: UploadFile[], options: UploadOptions): Promise<GearImage[]> {
    if (files.length === 0) throw badRequest('Pilih minimal 1 foto untuk diunggah')
    if (files.length > media.maxFilesPerUpload) throw badRequest(`Maksimal ${media.maxFilesPerUpload} foto per unggahan`)
    for (const file of files) this.assertFile(file)

    const product = await database.one<{ id: string; name: string }>(
      'SELECT id, name FROM products WHERE id = $1::uuid',
      [productId],
    )
    if (!product) throw notFound('Alat tidak ditemukan')

    await this.ensureStorage()
    if (process.env.VERCEL && !this.usesBlobStorage()) {
      throw badRequest('Upload foto di Vercel memerlukan storage Blob yang terhubung ke project')
    }
    const written: string[] = []
    try {
      const processed: { storageKey: string; imageUrl: string }[] = []
      for (const file of files) {
        const storageKey = `${productId}-${randomUUID()}.webp`
        const imageBuffer = await sharp(file.buffer, { failOn: 'error' })
          .rotate()
          .resize(media.outputWidth, media.outputHeight, { fit: 'contain', background: '#ffffff' })
          .webp({ quality: media.webpQuality })
          .toBuffer()

        if (this.usesBlobStorage()) {
          const blob = await put(`gear/${storageKey}`, imageBuffer, {
            access: 'public',
            contentType: 'image/webp',
          })
          written.push(blob.url)
          processed.push({ storageKey: blob.url, imageUrl: blob.url })
        } else {
          await fs.writeFile(path.join(gearDir, storageKey), imageBuffer)
          written.push(storageKey)
          processed.push({ storageKey, imageUrl: this.publicUrl(storageKey) })
        }
      }

      return await database.transaction(async (tx) => {
        const stats = await tx.query<{ count: number; max_order: number | null }>(
          'SELECT COUNT(*)::int AS count, MAX(sort_order) AS max_order FROM product_images WHERE product_id = $1::uuid',
          [productId],
        )
        const makePrimary = options.isPrimary || stats[0].count === 0
        if (makePrimary) {
          await tx.query('UPDATE product_images SET is_primary = FALSE WHERE product_id = $1::uuid', [productId])
        }

        let order = (stats[0].max_order ?? -1) + 1
        const inserted: GearImage[] = []
        for (const [index, item] of processed.entries()) {
          const rows = await tx.query<ImageRow>(
            `INSERT INTO product_images (product_id, image_url, storage_key, alt_text, is_primary, sort_order)
             VALUES ($1::uuid, $2, $3, $4, $5, $6) RETURNING *`,
            [productId, item.imageUrl, item.storageKey, options.altText || product.name, makePrimary && index === 0, order++],
          )
          inserted.push(mapImage(rows[0]))
        }
        await tx.query('UPDATE products SET updated_at = NOW() WHERE id = $1::uuid', [productId])
        return inserted
      })
    } catch (error) {
      await this.deleteFiles(written)
      if (error instanceof Error && /unsupported image format|Input buffer|corrupt/i.test(error.message)) {
        throw badRequest('File gambar rusak atau formatnya tidak didukung')
      }
      throw error
    }
  }

  async setPrimary(productId: string, imageId: string): Promise<GearImage[]> {
    await database.transaction(async (tx) => {
      const target = await tx.query<{ id: string }>(
        'SELECT id FROM product_images WHERE id = $1::uuid AND product_id = $2::uuid',
        [imageId, productId],
      )
      if (target.length === 0) throw notFound('Foto tidak ditemukan pada alat ini')
      await tx.query('UPDATE product_images SET is_primary = (id = $1::uuid) WHERE product_id = $2::uuid', [
        imageId,
        productId,
      ])
    })
    return this.listForProduct(productId)
  }

  /** Persists a new gallery order; ids not listed keep their relative order after the listed ones */
  async reorder(productId: string, imageIds: string[]): Promise<GearImage[]> {
    const current = await this.listForProduct(productId)
    const known = new Set(current.map((image) => image.id))
    const ordered = [...imageIds.filter((id) => known.has(id)), ...current.map((i) => i.id).filter((id) => !imageIds.includes(id))]

    await database.transaction(async (tx) => {
      for (const [index, id] of ordered.entries()) {
        await tx.query('UPDATE product_images SET sort_order = $1 WHERE id = $2::uuid', [index, id])
      }
    })
    return this.listForProduct(productId)
  }

  async remove(imageId: string): Promise<{ productId: string; images: GearImage[] }> {
    const removed = await database.transaction(async (tx) => {
      const rows = await tx.query<ImageRow>('DELETE FROM product_images WHERE id = $1::uuid RETURNING *', [imageId])
      if (rows.length === 0) throw notFound('Foto tidak ditemukan')
      const image = rows[0]
      if (image.is_primary) {
        // Promote the next photo in the gallery so the catalog card never loses its cover
        await tx.query(
          `UPDATE product_images SET is_primary = TRUE WHERE id = (
             SELECT id FROM product_images WHERE product_id = $1::uuid ORDER BY sort_order, created_at LIMIT 1)`,
          [image.product_id],
        )
      }
      return image
    })
    await this.deleteFiles([removed.storage_key])
    return { productId: removed.product_id, images: await this.listForProduct(removed.product_id) }
  }

  async deleteFiles(storageKeys: string[]) {
    await Promise.all(
      storageKeys.map(async (key) => {
        if (!key || key.startsWith('seed-external-')) return
        if (this.usesBlobStorage() && key.startsWith('http')) {
          await del(key).catch(() => undefined)
          return
        }
        const safeKey = path.basename(key)
        await fs.rm(path.join(gearDir, safeKey), { force: true }).catch(() => undefined)
      }),
    )
  }

  private usesBlobStorage() {
    return Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL && process.env.BLOB_STORE_ID))
  }

  private assertFile(file: UploadFile) {
    if (!media.allowedMimeTypes.includes(file.mimetype as (typeof media.allowedMimeTypes)[number])) {
      throw badRequest(`Format ${file.originalname} tidak didukung. Gunakan JPG, PNG, atau WEBP.`)
    }
    if (file.size > media.maxFileSizeBytes) {
      throw badRequest(`${file.originalname} melebihi batas ${media.maxFileSizeBytes / 1024 / 1024} MB`)
    }
  }

  private publicUrl(storageKey: string) {
    return `${storeConfig.server.publicBaseUrl}${media.publicPathPrefix}/${media.gearSubDir}/${storageKey}`
  }
}()

function mapImage(row: ImageRow): GearImage {
  return {
    id: row.id,
    productId: row.product_id,
    imageUrl: row.image_url,
    storageKey: row.storage_key,
    altText: row.alt_text,
    isPrimary: row.is_primary,
    sortOrder: row.sort_order,
    createdAt: toIso(row.created_at),
  }
}

interface ImageRow {
  id: string
  product_id: string
  image_url: string
  storage_key: string
  alt_text: string | null
  is_primary: boolean
  sort_order: number
  created_at: Date
}

export interface UploadFile {
  buffer: Buffer
  mimetype: string
  originalname: string
  size: number
}

export interface UploadOptions {
  altText?: string
  isPrimary?: boolean
}
