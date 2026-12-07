import fs from 'node:fs/promises'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { storeConfig } from '../config/storeConfig.js'
import { settingsApi } from '../config/settingsApi.js'
import { database } from './database.js'
import { schemaSql } from './schema.js'
import { seedCategories, seedFaqs, seedMountains, seedProducts, seedTrips } from './seedData.js'
import { slugify } from '../lib/text.js'

export const dbBootstrap = new class DbBootstrap {
  async ensure() {
    await database.exec(schemaSql)
    await database.query('ALTER TABLE rentals ADD COLUMN IF NOT EXISTS actual_pickup_at TIMESTAMPTZ')
    await database.query('ALTER TABLE rentals ADD COLUMN IF NOT EXISTS actual_return_at TIMESTAMPTZ')
    await database.query('ALTER TABLE rentals ADD COLUMN IF NOT EXISTS agreed_amount NUMERIC(12,2)')
    await database.query('ALTER TABLE rentals ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20)')
    await settingsApi.ensureDefaults()
    await this.syncLateReturnPolicy()
    const existing = await database.one<{ count: number }>('SELECT COUNT(*)::int AS count FROM categories')
    if (existing && existing.count > 0) {
      await this.syncSeedImages()
      await this.syncUploadedImages()
      await this.syncTrips()
      return false
    }
    await this.seed()
    await this.syncTrips()
    return true
  }

  private async syncSeedImages() {
    for (const item of seedProducts) {
      await database.query(
        `UPDATE product_images
         SET image_url = $1, alt_text = $2
         WHERE storage_key = $3`,
        [item.imageUrl, item.name, `seed-external-${item.sku}`],
      )
    }
  }

  private async syncLateReturnPolicy() {
    await database.query(
      `UPDATE faqs
       SET answer_id = $1, answer_en = $2
       WHERE question_id = $3`,
      [
        'Tersedia toleransi selama satu hari operasional berikutnya, pukul 09.00–20.00 WIB. Setelah pukul 20.00 pada hari toleransi, denda keterlambatan adalah Rp10.000 per hari. Kerusakan ringan dikenakan biaya perbaikan; alat hilang atau rusak berat diganti sesuai nilai barang.',
        'Late returns receive a grace period covering the next operating day, 09:00–20:00 WIB. After 20:00 on that grace day, the late fee is Rp10,000 per day. Minor damage is charged at repair cost; lost or heavily damaged gear is charged at replacement value.',
        'Bagaimana aturan denda keterlambatan & kerusakan?',
      ],
    )
    await database.query(
      `UPDATE faqs
       SET answer_id = $1, answer_en = $2
       WHERE question_id = $3`,
      [
        'Pembayaran dilakukan saat pengambilan barang di basecamp (tunai/QRIS/transfer). Tidak ada sistem DP; booking dicatat berdasarkan data pesanan dan ketersediaan alat.',
        'Payment is made when you pick up the gear at the basecamp (cash/QRIS/transfer). There is no deposit system; bookings are recorded based on the order details and gear availability.',
        'Kapan saya harus membayar?',
      ],
    )
  }

  private async syncTrips() {
    if (seedTrips.length === 0) {
      await database.query('DELETE FROM open_trips')
      return
    }

    const existing = await database.one<{ count: number }>('SELECT COUNT(*)::int AS count FROM open_trips')
    if (existing && existing.count > 0) return

    for (const trip of seedTrips) {
      await database.query(
        `INSERT INTO open_trips (title, mountain_name, departure_date, duration_text, price_per_pax, quota_total, quota_booked, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [trip.title, trip.mountainName, trip.departureDate, trip.durationText, trip.pricePerPax, trip.quotaTotal, trip.quotaBooked, trip.status],
      )
    }
  }

  private async syncUploadedImages() {
    const gearDir = path.join(storeConfig.media.uploadRootDir, storeConfig.media.gearSubDir)
    const uploadedImagePattern = /^[0-9a-f-]{36}-[0-9a-f-]{36}\.webp$/i
    let entries: { name: string; isFile: () => boolean }[]
    try {
      entries = await fs.readdir(gearDir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      if (!entry.isFile() || !uploadedImagePattern.test(entry.name)) continue
      const storageKey = entry.name
      const productId = storageKey.slice(0, 36)

      await database.transaction(async (tx) => {
        const product = await tx.query<{ id: string; name: string }>(
          'SELECT id, name FROM products WHERE id = $1::uuid',
          [productId],
        )
        if (product.length === 0) return

        const existingImage = await tx.query<{ id: string }>(
          'SELECT id FROM product_images WHERE storage_key = $1 LIMIT 1',
          [storageKey],
        )
        if (existingImage.length > 0) return

        const customImages = await tx.query<{ count: number }>(
          `SELECT COUNT(*)::int AS count FROM product_images
           WHERE product_id = $1::uuid AND storage_key NOT LIKE 'seed-external-%'`,
          [productId],
        )
        const makePrimary = Number(customImages[0]?.count ?? 0) === 0
        if (makePrimary) {
          await tx.query('UPDATE product_images SET is_primary = FALSE WHERE product_id = $1::uuid', [productId])
        }

        await tx.query(
          `INSERT INTO product_images (product_id, image_url, storage_key, alt_text, is_primary, sort_order)
           VALUES ($1::uuid, $2, $3, $4, $5, 0)`,
          [
            productId,
            `${storeConfig.server.publicBaseUrl}${storeConfig.media.publicPathPrefix}/${storeConfig.media.gearSubDir}/${storageKey}`,
            storageKey,
            product[0].name,
            makePrimary,
          ],
        )
      })
    }
  }

  async reset() {
    await database.exec(`
      DROP TABLE IF EXISTS rental_items, rentals, product_images, products, categories,
        users, mountains, open_trips, faqs, store_settings CASCADE
    `)
    await database.exec(schemaSql)
    await settingsApi.ensureDefaults()
    await this.seed()
  }

  private async seed() {
    await database.transaction(async (tx) => {
      for (const c of seedCategories) {
        await tx.query('INSERT INTO categories (slug, name_id, name_en, sort_order) VALUES ($1, $2, $3, $4)', [
          c.slug,
          c.nameId,
          c.nameEn,
          c.sortOrder,
        ])
      }

      for (const item of seedProducts) {
        const productRows = await tx.query<{ id: string }>(
          `INSERT INTO products (category_id, sku, name, slug, transaction_type, price, total_stock,
             cleaning_buffer_hours, short_spec, description, included_items, replacement_cost, is_featured)
           VALUES ((SELECT id FROM categories WHERE slug = $1), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           RETURNING id`,
          [
            item.category,
            item.sku,
            item.name,
            slugify(item.name),
            item.transactionType,
            item.price,
            item.totalStock,
            item.cleaningBufferHours,
            item.shortSpec,
            `${item.name} dari basecamp ${storeConfig.storeName}. ${item.shortSpec}. Dicek, dicuci, dan dijemur setiap selesai dipakai.`,
            item.includedItems,
            item.replacementCost,
            item.isFeatured,
          ],
        )

        await tx.query(
          `INSERT INTO product_images (product_id, image_url, storage_key, alt_text, is_primary, sort_order)
           VALUES ($1::uuid, $2, $3, $4, TRUE, 0)`,
          [productRows[0].id, item.imageUrl, `seed-external-${item.sku}`, item.name],
        )
      }

      for (const m of seedMountains) {
        await tx.query(
          'INSERT INTO mountains (name, province, elevation_masl, latitude, longitude) VALUES ($1, $2, $3, $4, $5)',
          [m.name, m.province, m.elevationMasl, m.latitude, m.longitude],
        )
      }

      for (const t of seedTrips) {
        await tx.query(
          `INSERT INTO open_trips (title, mountain_name, departure_date, duration_text, price_per_pax, quota_total, quota_booked, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [t.title, t.mountainName, t.departureDate, t.durationText, t.pricePerPax, t.quotaTotal, t.quotaBooked, t.status],
        )
      }

      for (const [index, f] of seedFaqs.entries()) {
        await tx.query(
          'INSERT INTO faqs (question_id, answer_id, question_en, answer_en, sort_order) VALUES ($1, $2, $3, $4, $5)',
          [f.questionId, f.answerId, f.questionEn, f.answerEn, index + 1],
        )
      }

      const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin12345'
      await tx.query(
        `INSERT INTO users (full_name, whatsapp_number, email, password_hash, role)
         VALUES ($1, $2, $3, $4, 'admin')`,
        [
          'Admin Basecamp Lameira',
          storeConfig.whatsappNumber,
          process.env.ADMIN_EMAIL ?? 'admin@lameiraadventure.com',
          await bcrypt.hash(adminPassword, storeConfig.auth.bcryptRounds),
        ],
      )

      await this.seedDemoRental(tx)
    })
  }

  /** One confirmed booking a few days ahead so date-based stock changes are visible immediately */
  private async seedDemoRental(tx: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) {
    const pickup = new Date()
    pickup.setUTCDate(pickup.getUTCDate() + 3)
    pickup.setUTCHours(2, 0, 0, 0) // 09:00 WIB
    const returnAt = new Date(pickup.getTime() + 2 * 24 * 3600 * 1000)
    const datePart = new Date().toLocaleDateString('sv-SE', { timeZone: storeConfig.timezone }).replaceAll('-', '')
    const code = `${storeConfig.bookingCodePrefix}-${datePart}-${storeConfig.bookingSequenceStart}`

    const rows = (await tx.query(
      `INSERT INTO rentals (booking_code, customer_name, customer_whatsapp, pickup_at, return_at, duration_days,
         total_amount, status, guarantee_type, guarantee_number, customer_notes)
       VALUES ($1, 'Rombongan Demo Merbabu', '6281234567890', $2, $3, 2, 340000, 'booked', 'E-KTP', '3471xxxxxxxx0001',
         'Data contoh dari seed — boleh dihapus')
       RETURNING id`,
      [code, pickup.toISOString(), returnAt.toISOString()],
    )) as { id: string }[]

    const lines: [string, number][] = [
      ['TND-DOME4', 3],
      ['SB-POLAR', 6],
    ]
    for (const [sku, qty] of lines) {
      await tx.query(
        `INSERT INTO rental_items (rental_id, product_id, transaction_type, quantity, unit_price, subtotal)
         SELECT $1, id, transaction_type, $2::int, price, price * $2::int * 2 FROM products WHERE sku = $3`,
        [rows[0].id, qty, sku],
      )
    }
  }
}()
