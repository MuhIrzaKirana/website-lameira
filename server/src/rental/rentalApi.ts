import { z } from 'zod'
import { storeConfig } from '../config/storeConfig.js'
import { database, type TxClient } from '../db/database.js'
import { gearApi } from '../gear/gearApi.js'
import { gearRegistry } from '../gear/gearRegistry.js'
import { badRequest, conflict, notFound } from '../lib/httpError.js'
import { formatRupiah, normalizeWhatsapp, toIso } from '../lib/text.js'
import { parseWith } from '../lib/validate.js'
import type {
  BookingRequest,
  BookingResult,
  AdminRentalStats,
  Rental,
  RentalItem,
  RentalExchangeItemRequest,
  PaymentMethod,
  RentalStatus,
  RentalStatusUpdate,
} from '../interface/index.js'

const MAX_CODE_RETRIES = 5

/** Allowed lifecycle moves (PRD FR-14): pending → booked → active → returned, cancel before pickup */
const TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  pending: ['booked', 'active', 'cancelled'],
  booked: ['active', 'cancelled'],
  active: ['returned'],
  returned: [],
  cancelled: [],
}

export const rentalApi = new class RentalApi {
  durationDays(pickup: Date, returnAt: Date) {
    const hours = (returnAt.getTime() - pickup.getTime()) / 3_600_000
    return Math.max(1, Math.ceil(hours / storeConfig.rental.hoursPerRentalDay))
  }

  async createBooking(raw: unknown, userId: string | null): Promise<BookingResult> {
    const request = parseWith(bookingSchema, raw)
    const { pickup, returnAt } = gearRegistry.resolveWindow(request.pickupAt, request.returnAt)
    if (pickup.getTime() < Date.now() - 60 * 60 * 1000) throw badRequest('Tanggal ambil sudah lewat')

    const items = mergeItems(request.items)
    const durationDays = this.durationDays(pickup, returnAt)

    for (let attempt = 1; attempt <= MAX_CODE_RETRIES; attempt++) {
      try {
        return await database.transaction((tx) => this.insertBooking(tx, request, items, pickup, returnAt, durationDays, userId))
      } catch (error) {
        const isCodeClash = (error as { code?: string }).code === '23505' && attempt < MAX_CODE_RETRIES
        if (!isCodeClash) throw error
      }
    }
    throw conflict('Gagal membuat kode booking, silakan coba lagi')
  }

  async list(filter: { status?: string; search?: string }): Promise<Rental[]> {
    const params: unknown[] = []
    const where: string[] = []
    if (filter.status && filter.status !== 'all') {
      params.push(filter.status)
      where.push(`r.status = $${params.length}`)
    }
    if (filter.search) {
      params.push(`%${filter.search}%`)
      where.push(
        `(r.booking_code ILIKE $${params.length} OR r.customer_name ILIKE $${params.length} OR r.customer_whatsapp ILIKE $${params.length})`,
      )
    }
    const rows = await database.query<RentalRow>(
      `SELECT r.* FROM rentals r ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY r.created_at DESC LIMIT 200`,
      params,
    )
    return this.attachItems(rows)
  }

  async adminStats(): Promise<AdminRentalStats> {
    const summary = await database.one<AdminStatsRow>(`
      WITH bounds AS (
        SELECT
          date_trunc('month', NOW() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta' AS month_start,
          date_trunc('year', NOW() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta' AS year_start
      )
      SELECT
        COALESCE(SUM(r.total_amount) FILTER (WHERE r.status <> 'cancelled' AND r.created_at >= b.month_start), 0) AS month_revenue,
        COALESCE(SUM(r.total_amount) FILTER (WHERE r.status <> 'cancelled' AND r.created_at >= b.year_start), 0) AS year_revenue,
        COALESCE(SUM(r.penalty_fee) FILTER (WHERE r.status <> 'cancelled' AND r.created_at >= b.month_start), 0) AS month_penalty,
        COALESCE(SUM(r.penalty_fee) FILTER (WHERE r.status <> 'cancelled' AND r.created_at >= b.year_start), 0) AS year_penalty,
        COUNT(*) FILTER (WHERE r.created_at >= b.month_start) AS month_booking_count,
        COUNT(*) FILTER (WHERE r.created_at >= b.year_start) AS year_booking_count,
        COUNT(*) AS total_bookings,
        COUNT(*) FILTER (WHERE r.status = 'pending') AS pending_bookings,
        COUNT(*) FILTER (WHERE r.status IN ('booked', 'active')) AS active_bookings,
        COUNT(*) FILTER (WHERE r.status = 'returned') AS completed_bookings,
        COUNT(*) FILTER (WHERE r.status = 'cancelled') AS cancelled_bookings,
        COALESCE((
          SELECT SUM(ri.quantity)
          FROM rental_items ri
          JOIN rentals included ON included.id = ri.rental_id
          WHERE included.status <> 'cancelled'
        ), 0) AS total_units,
        to_char(NOW() AT TIME ZONE 'Asia/Jakarta', 'TMMonth YYYY') AS month_label,
        to_char(NOW() AT TIME ZONE 'Asia/Jakarta', 'YYYY') AS year_label
      FROM rentals r
      CROSS JOIN bounds b
    `)

    const topProduct = await database.one<{ name: string; quantity: number }>(`
      SELECT p.name, SUM(ri.quantity)::int AS quantity
      FROM rental_items ri
      JOIN rentals r ON r.id = ri.rental_id
      JOIN products p ON p.id = ri.product_id
      WHERE r.status <> 'cancelled'
      GROUP BY p.id, p.name
      ORDER BY SUM(ri.quantity) DESC, p.name ASC
      LIMIT 1
    `)

    if (!summary) {
      throw new Error('Statistik pesanan tidak tersedia')
    }

    return {
      monthLabel: summary.month_label.trim(),
      yearLabel: summary.year_label,
      monthRevenue: Number(summary.month_revenue),
      yearRevenue: Number(summary.year_revenue),
      monthPenalty: Number(summary.month_penalty),
      yearPenalty: Number(summary.year_penalty),
      monthBookingCount: Number(summary.month_booking_count),
      yearBookingCount: Number(summary.year_booking_count),
      totalBookings: Number(summary.total_bookings),
      pendingBookings: Number(summary.pending_bookings),
      activeBookings: Number(summary.active_bookings),
      completedBookings: Number(summary.completed_bookings),
      cancelledBookings: Number(summary.cancelled_bookings),
      totalUnits: Number(summary.total_units),
      topProduct: topProduct ? { name: topProduct.name, quantity: Number(topProduct.quantity) } : null,
    }
  }

  async listForUser(userId: string, whatsapp: string): Promise<Rental[]> {
    const rows = await database.query<RentalRow>(
      `SELECT * FROM rentals WHERE user_id = $1::uuid OR customer_whatsapp = $2 ORDER BY created_at DESC LIMIT 100`,
      [userId, whatsapp],
    )
    return this.attachItems(rows)
  }

  async get(id: string): Promise<Rental> {
    const rows = await database.query<RentalRow>('SELECT * FROM rentals WHERE id = $1::uuid', [id])
    if (rows.length === 0) throw notFound('Pesanan tidak ditemukan')
    const [rental] = await this.attachItems(rows)
    return rental
  }

  async deleteCancelled(id: string): Promise<void> {
    await database.transaction(async (tx) => {
      const rows = await tx.query<{ status: RentalStatus }>(
        'SELECT status FROM rentals WHERE id = $1::uuid FOR UPDATE',
        [id],
      )
      const rental = rows[0]
      if (!rental) throw notFound('Pesanan tidak ditemukan')
      if (rental.status !== 'cancelled') {
        throw badRequest('Hanya pesanan dengan status cancelled yang dapat dihapus permanen')
      }
      await tx.query('DELETE FROM rentals WHERE id = $1::uuid', [id])
    })
  }

  async updateStatus(id: string, raw: unknown): Promise<Rental> {
    const update = parseWith(statusSchema, raw)

    await database.transaction(async (tx) => {
      const rows = await tx.query<RentalRow>('SELECT * FROM rentals WHERE id = $1::uuid FOR UPDATE', [id])
      const rental = rows[0]
      if (!rental) throw notFound('Pesanan tidak ditemukan')

      const nextStatus = update.status ?? rental.status
      const statusChanged = nextStatus !== rental.status
      if (statusChanged && !TRANSITIONS[rental.status].includes(nextStatus)) {
        throw badRequest(`Status tidak bisa diubah dari ${rental.status} ke ${nextStatus}`)
      }

      const guaranteeType = update.guaranteeType !== undefined ? update.guaranteeType : rental.guarantee_type
      const guaranteeNumber = update.guaranteeNumber !== undefined ? update.guaranteeNumber : rental.guarantee_number
      const paymentMethod = update.paymentMethod !== undefined ? update.paymentMethod : rental.payment_method
      if (statusChanged && nextStatus === 'active' && (!guaranteeType || !guaranteeNumber)) {
        throw badRequest('Catat jenis & nomor kartu jaminan sebelum alat diserahkan (status active)')
      }

      const reservesStock = statusChanged && rental.status === 'pending' && (nextStatus === 'booked' || nextStatus === 'active')
      if (reservesStock) await this.assertStockForExisting(tx, rental)
      if (statusChanged && nextStatus === 'active') await this.deductConsumables(tx, rental.id)

      await tx.query(
        `UPDATE rentals SET status = $1, guarantee_type = $2, guarantee_number = $3, payment_method = $4,
           actual_pickup_at = COALESCE($5::timestamptz, actual_pickup_at),
           actual_return_at = COALESCE($6::timestamptz, actual_return_at),
           agreed_amount = COALESCE($7, agreed_amount, total_amount),
           penalty_fee = COALESCE($8, penalty_fee),
           admin_notes = CASE WHEN $9::boolean THEN $10 ELSE admin_notes END, updated_at = NOW()
         WHERE id = $11::uuid`,
        [
          nextStatus,
          guaranteeType,
          guaranteeNumber,
          paymentMethod,
          update.actualPickupAt ?? null,
          update.actualReturnAt ?? null,
          update.agreedAmount ?? null,
          update.penaltyFee ?? null,
          update.adminNotes !== undefined,
          update.adminNotes ?? null,
          id,
        ],
      )

      for (const condition of update.itemConditions ?? []) {
        await tx.query(
          `UPDATE rental_items SET
             checkout_condition = COALESCE($1, checkout_condition),
             return_condition = CASE WHEN $2::boolean THEN $3 ELSE return_condition END
           WHERE id = $4::uuid AND rental_id = $5::uuid`,
          [
            condition.checkoutCondition ?? null,
            condition.returnCondition !== undefined,
            condition.returnCondition ?? null,
            condition.itemId,
            id,
          ],
        )
      }
    })

    return this.get(id)
  }

  async addItems(id: string, raw: unknown): Promise<Rental> {
    const input = parseWith(addItemsSchema, raw)
    const items = mergeItems(input.items)

    await database.transaction(async (tx) => {
      const rows = await tx.query<RentalRow>('SELECT * FROM rentals WHERE id = $1::uuid FOR UPDATE', [id])
      const rental = rows[0]
      if (!rental) throw notFound('Pesanan tidak ditemukan')
      if (!['pending', 'booked', 'active'].includes(rental.status)) {
        throw badRequest('Alat tambahan hanya dapat dimasukkan ke pesanan pending, booked, atau active')
      }

      const stock = await gearApi.lockAvailability(
        tx,
        items.map((item) => item.productId),
        new Date(rental.pickup_at),
        new Date(rental.return_at),
        rental.id,
      )
      const existingRows = await tx.query<ExistingRentalItemRow>(
        `SELECT id, product_id, quantity, unit_price, subtotal, transaction_type
         FROM rental_items
         WHERE rental_id = $1::uuid AND product_id = ANY($2::uuid[])
         ORDER BY id
         FOR UPDATE`,
        [rental.id, items.map((item) => item.productId)],
      )
      const existingByProduct = new Map(existingRows.map((item) => [item.product_id, item]))
      const shortages: string[] = []
      let additionalTotal = 0
      const addedConsumables: { productId: string; quantity: number }[] = []

      for (const item of items) {
        const product = stock.get(item.productId)
        if (!product || !product.isActive) throw badRequest('Ada alat tambahan yang sudah tidak aktif')
        if (item.quantity > product.availableStock) {
          shortages.push(`${product.name} (sisa ${product.availableStock})`)
          continue
        }

        const existing = existingByProduct.get(item.productId)
        const durationMultiplier = product.transactionType === 'sewa' ? rental.duration_days : 1
        const unitPrice = existing ? Number(existing.unit_price) : product.price
        const nextQuantity = (existing?.quantity ?? 0) + item.quantity
        const nextSubtotal = unitPrice * nextQuantity * durationMultiplier

        if (existing) {
          additionalTotal += nextSubtotal - Number(existing.subtotal)
          await tx.query(
            `UPDATE rental_items SET quantity = $1, subtotal = $2 WHERE id = $3::uuid`,
            [nextQuantity, nextSubtotal, existing.id],
          )
        } else {
          const subtotal = product.price * item.quantity * durationMultiplier
          additionalTotal += subtotal
          await tx.query(
            `INSERT INTO rental_items (rental_id, product_id, transaction_type, quantity, unit_price, subtotal)
             VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6)`,
            [rental.id, product.id, product.transactionType, item.quantity, product.price, subtotal],
          )
        }

        if (rental.status === 'active' && product.transactionType === 'beli') {
          addedConsumables.push({ productId: product.id, quantity: item.quantity })
        }
      }

      if (shortages.length) throw conflict(`Stok tidak mencukupi untuk alat tambahan: ${shortages.join(', ')}`)

      if (addedConsumables.length > 0) {
        for (const item of addedConsumables) {
          await tx.query(
            `UPDATE products SET total_stock = GREATEST(total_stock - $1::int, 0), updated_at = NOW()
             WHERE id = $2::uuid`,
            [item.quantity, item.productId],
          )
        }
      }

      await tx.query(
        `UPDATE rentals SET
           agreed_amount = CASE WHEN agreed_amount IS NULL OR agreed_amount = total_amount THEN total_amount + $1 ELSE agreed_amount END,
           total_amount = total_amount + $1,
           updated_at = NOW()
         WHERE id = $2::uuid`,
        [additionalTotal, rental.id],
      )
    })

    return this.get(id)
  }

  async exchangeItem(id: string, raw: unknown): Promise<Rental> {
    const input = parseWith(exchangeItemSchema, raw)

    await database.transaction(async (tx) => {
      const rentalRows = await tx.query<RentalRow>('SELECT * FROM rentals WHERE id = $1::uuid FOR UPDATE', [id])
      const rental = rentalRows[0]
      if (!rental) throw notFound('Pesanan tidak ditemukan')
      if (!['pending', 'booked', 'active'].includes(rental.status)) {
        throw badRequest('Tukar alat hanya dapat dilakukan pada pesanan pending, booked, atau active')
      }

      const oldRows = await tx.query<ExistingRentalItemRow>(
        `SELECT id, product_id, quantity, unit_price, subtotal, transaction_type
         FROM rental_items
         WHERE id = $1::uuid AND rental_id = $2::uuid
         FOR UPDATE`,
        [input.itemId, rental.id],
      )
      const oldItem = oldRows[0]
      if (!oldItem) throw notFound('Item pesanan tidak ditemukan')
      if (oldItem.product_id === input.replacementProductId) {
        throw badRequest('Pilih alat pengganti yang berbeda dari alat lama')
      }

      const stock = await gearApi.lockAvailability(
        tx,
        [oldItem.product_id, input.replacementProductId],
        new Date(rental.pickup_at),
        new Date(rental.return_at),
        rental.id,
      )
      const replacement = stock.get(input.replacementProductId)
      if (!replacement || !replacement.isActive) throw badRequest('Alat pengganti sudah tidak aktif')
      if (oldItem.quantity > replacement.availableStock) {
        throw conflict(`Stok alat pengganti tidak mencukupi: ${replacement.name} (sisa ${replacement.availableStock})`)
      }

      const targetRows = await tx.query<ExistingRentalItemRow>(
        `SELECT id, product_id, quantity, unit_price, subtotal, transaction_type
         FROM rental_items
         WHERE rental_id = $1::uuid AND product_id = $2::uuid AND id <> $3::uuid
         ORDER BY id
         FOR UPDATE`,
        [rental.id, input.replacementProductId, oldItem.id],
      )
      const targetItem = targetRows[0]
      const durationMultiplier = replacement.transactionType === 'sewa' ? rental.duration_days : 1
      const replacementSubtotal = replacement.price * oldItem.quantity * durationMultiplier
      let nextTotal = Number(rental.total_amount) - Number(oldItem.subtotal) + replacementSubtotal

      if (targetItem) {
        const targetSubtotal = Number(targetItem.subtotal) + replacementSubtotal
        const targetQuantity = targetItem.quantity + oldItem.quantity
        const weightedUnitPrice = targetSubtotal / durationMultiplier / targetQuantity
        await tx.query(
          `UPDATE rental_items SET quantity = $1, unit_price = $2, subtotal = $3 WHERE id = $4::uuid`,
          [targetQuantity, weightedUnitPrice, targetSubtotal, targetItem.id],
        )
        await tx.query('DELETE FROM rental_items WHERE id = $1::uuid', [oldItem.id])
        nextTotal = Number(rental.total_amount) - Number(oldItem.subtotal) + targetSubtotal - Number(targetItem.subtotal)
      } else {
        await tx.query(
          `UPDATE rental_items SET product_id = $1::uuid, transaction_type = $2,
             unit_price = $3, subtotal = $4, checkout_condition = 'Lengkap & Baik', return_condition = NULL
           WHERE id = $5::uuid`,
          [replacement.id, replacement.transactionType, replacement.price, replacementSubtotal, oldItem.id],
        )
      }

      if (rental.status === 'active') {
        if (oldItem.transaction_type === 'beli') {
          await tx.query(
            `UPDATE products SET total_stock = total_stock + $1::int, updated_at = NOW() WHERE id = $2::uuid`,
            [oldItem.quantity, oldItem.product_id],
          )
        }
        if (replacement.transactionType === 'beli') {
          await tx.query(
            `UPDATE products SET total_stock = GREATEST(total_stock - $1::int, 0), updated_at = NOW() WHERE id = $2::uuid`,
            [oldItem.quantity, replacement.id],
          )
        }
      }

      await tx.query(
        `UPDATE rentals SET
           agreed_amount = CASE WHEN agreed_amount IS NULL OR agreed_amount = total_amount THEN $1 ELSE agreed_amount END,
           total_amount = $1,
           updated_at = NOW()
         WHERE id = $2::uuid`,
        [nextTotal, rental.id],
      )
    })

    return this.get(id)
  }

  buildWhatsappMessage(input: WhatsappMessageInput) {
    const fmt = (date: Date) =>
      date.toLocaleString('id-ID', {
        timeZone: storeConfig.timezone,
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'

    const rentLines = input.lines.filter((line) => line.transactionType === 'sewa')
    const buyLines = input.lines.filter((line) => line.transactionType === 'beli')
    const parts = [
      `Halo ${storeConfig.storeName}, saya ingin booking alat.`,
      '',
      `*Kode Booking:* ${input.bookingCode}`,
      `*Nama:* ${input.customerName}`,
      `*No. WA:* ${input.customerWhatsapp}`,
      `*Ambil:* ${fmt(input.pickup)}`,
      `*Kembali:* ${fmt(input.returnAt)}`,
      `*Durasi Sewa:* ${input.durationDays} hari`,
    ]
    if (rentLines.length) {
      parts.push('', '*Item Sewa:*')
      rentLines.forEach((line, i) =>
        parts.push(
          `${i + 1}. ${line.name} — ${line.quantity} x ${formatRupiah(line.unitPrice)} x ${input.durationDays} hari = ${formatRupiah(line.subtotal)}`,
        ),
      )
    }
    if (buyLines.length) {
      parts.push('', '*Item Beli:*')
      buyLines.forEach((line, i) =>
        parts.push(`${i + 1}. ${line.name} — ${line.quantity} x ${formatRupiah(line.unitPrice)} = ${formatRupiah(line.subtotal)}`),
      )
    }
    parts.push('', `*Total Estimasi:* ${formatRupiah(input.totalAmount)}`)
    if (input.customerNotes) parts.push(`*Catatan:* ${input.customerNotes}`)
    parts.push('', 'Mohon konfirmasi ketersediaannya. Terima kasih!')
    return parts.join('\n')
  }

  whatsappUrl(message: string) {
    return `https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(message)}`
  }

  private async insertBooking(
    tx: TxClient,
    request: BookingRequest,
    items: { productId: string; quantity: number }[],
    pickup: Date,
    returnAt: Date,
    durationDays: number,
    userId: string | null,
  ): Promise<BookingResult> {
    const stock = await gearApi.lockAvailability(tx, items.map((i) => i.productId), pickup, returnAt)
    const shortages: { productId: string; name: string; requested: number; available: number }[] = []

    const lines = items.map((item) => {
      const product = stock.get(item.productId)
      if (!product || !product.isActive) throw badRequest('Ada alat di keranjang yang sudah tidak tersedia')
      if (item.quantity > product.availableStock) {
        shortages.push({ productId: product.id, name: product.name, requested: item.quantity, available: product.availableStock })
      }
      const multiplier = product.transactionType === 'sewa' ? durationDays : 1
      return {
        productId: product.id,
        name: product.name,
        transactionType: product.transactionType,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal: product.price * item.quantity * multiplier,
      }
    })

    if (shortages.length) {
      const summary = shortages.map((s) => `${s.name} (sisa ${s.available})`).join(', ')
      throw conflict(`Stok tidak mencukupi pada tanggal tersebut: ${summary}`, shortages)
    }

    const totalAmount = lines.reduce((sum, line) => sum + line.subtotal, 0)
    const bookingCode = await this.nextBookingCode(tx)
    const customerWhatsapp = normalizeWhatsapp(request.customerWhatsapp)

    const rentalRows = await tx.query<{ id: string }>(
      `INSERT INTO rentals (booking_code, user_id, customer_name, customer_whatsapp, pickup_at, return_at,
         duration_days, total_amount, agreed_amount, customer_notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9) RETURNING id`,
      [
        bookingCode,
        userId,
        request.customerName,
        customerWhatsapp,
        pickup.toISOString(),
        returnAt.toISOString(),
        durationDays,
        totalAmount,
        request.customerNotes ?? null,
      ],
    )
    for (const line of lines) {
      await tx.query(
        `INSERT INTO rental_items (rental_id, product_id, transaction_type, quantity, unit_price, subtotal)
         VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6)`,
        [rentalRows[0].id, line.productId, line.transactionType, line.quantity, line.unitPrice, line.subtotal],
      )
    }

    const message = this.buildWhatsappMessage({
      bookingCode,
      customerName: request.customerName,
      customerWhatsapp,
      pickup,
      returnAt,
      durationDays,
      lines,
      totalAmount,
      customerNotes: request.customerNotes ?? null,
    })
    return { bookingCode, durationDays, totalAmount, whatsappUrl: this.whatsappUrl(message) }
  }

  /** LMR-YYYYMMDD-XXX where XXX is the next daily sequence (starting at 101), date in WIB */
  private async nextBookingCode(tx: TxClient) {
    const datePart = new Date().toLocaleDateString('sv-SE', { timeZone: storeConfig.timezone }).replaceAll('-', '')
    const prefix = `${storeConfig.bookingCodePrefix}-${datePart}-`
    const rows = await tx.query<{ last: number | null }>(
      `SELECT MAX(CAST(SUBSTRING(booking_code FROM ${prefix.length + 1}) AS INT)) AS last
       FROM rentals WHERE booking_code LIKE $1`,
      [`${prefix}%`],
    )
    const next = Math.max((rows[0]?.last ?? 0) + 1, storeConfig.bookingSequenceStart)
    return `${prefix}${next}`
  }

  private async assertStockForExisting(tx: TxClient, rental: RentalRow) {
    const items = await tx.query<{ product_id: string; quantity: number }>(
      'SELECT product_id, SUM(quantity)::int AS quantity FROM rental_items WHERE rental_id = $1::uuid GROUP BY product_id',
      [rental.id],
    )
    const stock = await gearApi.lockAvailability(
      tx,
      items.map((i) => i.product_id),
      new Date(rental.pickup_at),
      new Date(rental.return_at),
      rental.id,
    )
    const shortages = items
      .map((item) => ({ item, product: stock.get(item.product_id) }))
      .filter(({ item, product }) => !product || item.quantity > product.availableStock)
    if (shortages.length === 0) return
    const summary = shortages.map(({ product }) => `${product?.name ?? 'Alat'} (sisa ${product?.availableStock ?? 0})`).join(', ')
    throw conflict(`Stok bentrok dengan pesanan lain: ${summary}`)
  }

  /** Consumables leave the shelf for good when the order is handed over */
  private async deductConsumables(tx: TxClient, rentalId: string) {
    await tx.query(
      `UPDATE products p SET total_stock = GREATEST(p.total_stock - x.qty, 0), updated_at = NOW()
       FROM (SELECT product_id, SUM(quantity)::int AS qty FROM rental_items
             WHERE rental_id = $1::uuid AND transaction_type = 'beli' GROUP BY product_id) x
       WHERE p.id = x.product_id`,
      [rentalId],
    )
  }

  private async attachItems(rows: RentalRow[]): Promise<Rental[]> {
    if (rows.length === 0) return []
    const itemRows = await database.query<RentalItemRow>(
      `SELECT ri.*, p.name AS product_name, p.sku AS product_sku, p.replacement_cost AS replacement_cost
       FROM rental_items ri JOIN products p ON p.id = ri.product_id
       WHERE ri.rental_id = ANY($1::uuid[])
       ORDER BY ri.transaction_type DESC, p.name`,
      [rows.map((r) => r.id)],
    )
    const grouped = new Map<string, RentalItem[]>()
    for (const row of itemRows) {
      const list = grouped.get(row.rental_id) ?? []
      list.push({
        id: row.id,
        productId: row.product_id,
        productName: row.product_name,
        productSku: row.product_sku,
        transactionType: row.transaction_type,
        quantity: row.quantity,
        unitPrice: Number(row.unit_price),
        subtotal: Number(row.subtotal),
        replacementCost: Number(row.replacement_cost ?? 0),
        checkoutCondition: row.checkout_condition,
        returnCondition: row.return_condition,
      })
      grouped.set(row.rental_id, list)
    }
    return rows.map((row) => ({
      id: row.id,
      bookingCode: row.booking_code,
      userId: row.user_id,
      customerName: row.customer_name,
      customerWhatsapp: row.customer_whatsapp,
      pickupAt: toIso(row.pickup_at),
      returnAt: toIso(row.return_at),
      actualPickupAt: row.actual_pickup_at ? toIso(row.actual_pickup_at) : null,
      actualReturnAt: row.actual_return_at ? toIso(row.actual_return_at) : null,
      durationDays: row.duration_days,
      totalAmount: Number(row.total_amount),
      agreedAmount: Number(row.agreed_amount ?? row.total_amount),
      penaltyFee: Number(row.penalty_fee),
      paymentMethod: row.payment_method,
      guaranteeType: row.guarantee_type,
      guaranteeNumber: row.guarantee_number,
      status: row.status,
      customerNotes: row.customer_notes,
      adminNotes: row.admin_notes,
      createdAt: toIso(row.created_at),
      updatedAt: toIso(row.updated_at),
      items: grouped.get(row.id) ?? [],
    }))
  }
}()

function mergeItems(items: { productId: string; quantity: number }[]) {
  const merged = new Map<string, number>()
  for (const item of items) merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity)
  return [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }))
}

const bookingSchema = z.object({
  customerName: z.string().trim().min(2, 'nama minimal 2 huruf').max(120),
  customerWhatsapp: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{9,20}$/, 'nomor WhatsApp tidak valid'),
  pickupAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'tanggal ambil tidak valid'),
  returnAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'tanggal kembali tidak valid'),
  items: z
    .array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().int().min(1).max(500) }))
    .min(1, 'keranjang masih kosong')
    .max(60),
  customerNotes: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((v) => v || null),
}) satisfies z.ZodType<BookingRequest, unknown>

const addItemsSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().int().min(1).max(500) }))
    .min(1, 'pilih minimal satu alat tambahan')
    .max(60),
})

const exchangeItemSchema = z.object({
  itemId: z.string().uuid(),
  replacementProductId: z.string().uuid(),
}) satisfies z.ZodType<RentalExchangeItemRequest, unknown>

const statusSchema = z.object({
  status: z.enum(['pending', 'booked', 'active', 'returned', 'cancelled']).optional(),
  guaranteeType: z.enum(['E-KTP', 'SIM', 'KTM', 'PASPOR']).nullish(),
  guaranteeNumber: z
    .string()
    .trim()
    .max(50)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null)),
  actualPickupAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'waktu pengambilan aktual tidak valid')
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null)),
  actualReturnAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'waktu pengembalian aktual tidak valid')
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null)),
  agreedAmount: z.coerce.number().min(0).optional(),
  penaltyFee: z.coerce.number().min(0).optional(),
  paymentMethod: z.enum(['tunai', 'qris', 'transfer']).nullish(),
  adminNotes: z.string().trim().max(2000).nullish(),
  itemConditions: z
    .array(
      z.object({
        itemId: z.string().uuid(),
        checkoutCondition: z.string().trim().max(100).optional(),
        returnCondition: z.string().trim().max(100).nullish(),
      }),
    )
    .optional(),
}) satisfies z.ZodType<RentalStatusUpdate, unknown>

interface RentalRow {
  id: string
  booking_code: string
  user_id: string | null
  customer_name: string
  customer_whatsapp: string
  pickup_at: Date
  return_at: Date
  actual_pickup_at: Date | null
  actual_return_at: Date | null
  duration_days: number
  total_amount: number
  agreed_amount: number | null
  penalty_fee: number
  payment_method: PaymentMethod | null
  guarantee_type: Rental['guaranteeType']
  guarantee_number: string | null
  status: RentalStatus
  customer_notes: string | null
  admin_notes: string | null
  created_at: Date
  updated_at: Date
}

interface AdminStatsRow {
  month_label: string
  year_label: string
  month_revenue: number
  year_revenue: number
  month_penalty: number
  year_penalty: number
  month_booking_count: number
  year_booking_count: number
  total_bookings: number
  pending_bookings: number
  active_bookings: number
  completed_bookings: number
  cancelled_bookings: number
  total_units: number
}

interface RentalItemRow {
  id: string
  rental_id: string
  product_id: string
  product_name: string
  product_sku: string
  transaction_type: 'sewa' | 'beli'
  quantity: number
  unit_price: number
  subtotal: number
  replacement_cost: number
  checkout_condition: string
  return_condition: string | null
}

interface ExistingRentalItemRow {
  id: string
  product_id: string
  quantity: number
  unit_price: number
  subtotal: number
  transaction_type: 'sewa' | 'beli'
}

interface WhatsappMessageInput {
  bookingCode: string
  customerName: string
  customerWhatsapp: string
  pickup: Date
  returnAt: Date
  durationDays: number
  lines: { name: string; transactionType: 'sewa' | 'beli'; quantity: number; unitPrice: number; subtotal: number }[]
  totalAmount: number
  customerNotes: string | null
}
