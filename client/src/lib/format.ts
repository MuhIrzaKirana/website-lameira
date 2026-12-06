import { storeConfig } from '../config/storeConfig'
import type { Locale } from '../interface'

export function formatRupiah(amount: number) {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`
}

export function formatDateTimeWib(iso: string, locale: Locale = 'id') {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return (
    date.toLocaleString(locale === 'id' ? 'id-ID' : 'en-GB', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB'
  )
}

export function formatDateShort(isoDate: string, locale: Locale = 'id') {
  const date = new Date(`${isoDate.slice(0, 10)}T00:00:00+07:00`)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/** Converts an ISO timestamp into YYYY-MM-DDTHH:mm in browser local time for <input type="datetime-local"> */
export function toDateTimeLocalInput(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function defaultRentalWindow() {
  const pickup = new Date()
  pickup.setDate(pickup.getDate() + 1)
  pickup.setHours(9, 0, 0, 0)
  const returnAt = new Date(pickup.getTime() + 2 * 24 * 3600 * 1000)
  return {
    pickupAt: pickup.toISOString(),
    returnAt: returnAt.toISOString(),
  }
}

export function buildWhatsappDirectUrl(message?: string, phone: string = storeConfig.whatsappNumber) {
  const cleanPhone = phone.replace(/\D/g, '')
  if (!message) return `https://wa.me/${cleanPhone}`
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
}

export function resolveGearImageUrl(url?: string | null) {
  if (!url || url.trim().length === 0) return storeConfig.fallbackGearImage
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  if (apiBaseUrl && url.startsWith('/')) return `${apiBaseUrl}${url}`
  return url
}

export function applyGearImageFallback(event: { currentTarget: HTMLImageElement }) {
  const img = event.currentTarget
  if (img.dataset.fallbackApplied === '1') return
  img.dataset.fallbackApplied = '1'
  img.src = storeConfig.fallbackGearImage
}
