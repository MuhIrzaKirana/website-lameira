import { httpClient } from '../lib/httpClient'
import type {
  BookingRequest,
  BookingResult,
  CartItem,
  CartTotals,
  AdminRentalStats,
  Rental,
  RentalAddItemsRequest,
  RentalExchangeItemRequest,
  RentalStatusUpdate,
} from '../interface'

export const rentalApi = new class RentalApi {
  computeDurationDays(pickupAt: string, returnAt: string) {
    const start = Date.parse(pickupAt)
    const end = Date.parse(returnAt)
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1
    return Math.max(1, Math.ceil((end - start) / (24 * 3_600_000)))
  }

  /**
   * Hybrid cart calculator (PRD FR-04):
   *   (Total Harga Sewa Harian × Qty × Durasi Hari) + (Total Harga Beli × Qty)
   */
  calculateTotals(items: CartItem[], pickupAt: string, returnAt: string): CartTotals {
    const durationDays = this.computeDurationDays(pickupAt, returnAt)
    let rentSubtotal = 0
    let buySubtotal = 0
    let totalUnits = 0

    for (const item of items) {
      totalUnits += item.quantity
      if (item.transactionType === 'sewa') {
        rentSubtotal += item.unitPrice * item.quantity * durationDays
      } else {
        buySubtotal += item.unitPrice * item.quantity
      }
    }

    return {
      durationDays,
      rentSubtotal,
      buySubtotal,
      totalAmount: rentSubtotal + buySubtotal,
      totalUnits,
    }
  }

  createBooking(payload: BookingRequest) {
    return httpClient.post<BookingResult>('/api/bookings', payload)
  }

  myRentals() {
    return httpClient.get<Rental[]>('/api/me/rentals')
  }

  adminList(filter: { status?: string; search?: string } = {}) {
    return httpClient.get<Rental[]>('/api/admin/rentals', filter)
  }

  adminStats() {
    return httpClient.get<AdminRentalStats>('/api/admin/rental-stats')
  }

  adminUpdateStatus(id: string, update: RentalStatusUpdate) {
    return httpClient.patch<Rental>(`/api/admin/rentals/${encodeURIComponent(id)}/status`, update)
  }

  adminAddItems(id: string, request: RentalAddItemsRequest) {
    return httpClient.post<Rental>(`/api/admin/rentals/${encodeURIComponent(id)}/items`, request)
  }

  adminExchangeItem(id: string, request: RentalExchangeItemRequest) {
    return httpClient.post<Rental>(`/api/admin/rentals/${encodeURIComponent(id)}/exchange-item`, request)
  }

  adminDeleteCancelled(id: string) {
    return httpClient.delete<void>(`/api/admin/rentals/${encodeURIComponent(id)}`)
  }
}()
