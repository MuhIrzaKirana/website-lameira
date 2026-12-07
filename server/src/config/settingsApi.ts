import dns from 'node:dns'
import { z } from 'zod'
import { storeConfig } from '../config/storeConfig.js'
import { database } from '../db/database.js'
import { toIso } from '../lib/text.js'
import { parseWith } from '../lib/validate.js'
import type { StoreSettings } from '../interface/index.js'

dns.setDefaultResultOrder('ipv4first')

const NOMINATIM_HEADERS = {
  'User-Agent': `${storeConfig.storeName.replace(/\s+/g, '')}/1.0 (basecamp-locator)`,
  'Accept-Language': 'id,en',
}

export const DEFAULT_SETTINGS = {
  cityLabel: 'PEKALONGAN BASECAMP',
  address: 'Kota Pekalongan, Jawa Tengah',
  operatingHoursId: 'Setiap Hari • 09.00 – 20.00 WIB',
  operatingHoursEn: 'Daily • 09:00 – 20:00 WIB',
  latitude: -6.8898,
  longitude: 109.6746,
  googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeConfig.storeName + ' Kota Pekalongan Jawa Tengah')}`,
}

const LEGACY_DEFAULT_SETTINGS = {
  cityLabel: 'YOGYAKARTA BASECAMP',
  address: 'Jl. Kusbini No.60, Klitren, Gondokusuman, Kota Yogyakarta, DIY 55222',
  latitude: -7.7868,
  longitude: 110.3812,
}

export const settingsApi = new class SettingsApi {
  async ensureDefaults() {
    await database.query(
      `INSERT INTO store_settings (id, city_label, address, operating_hours_id, operating_hours_en, latitude, longitude, google_maps_url)
       VALUES (1, $1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [
        DEFAULT_SETTINGS.cityLabel,
        DEFAULT_SETTINGS.address,
        DEFAULT_SETTINGS.operatingHoursId,
        DEFAULT_SETTINGS.operatingHoursEn,
        DEFAULT_SETTINGS.latitude,
        DEFAULT_SETTINGS.longitude,
        DEFAULT_SETTINGS.googleMapsUrl,
      ],
    )
    await database.query(
      `UPDATE store_settings SET city_label = $1, address = $2, latitude = $3, longitude = $4, google_maps_url = $5, updated_at = NOW()
       WHERE id = 1 AND city_label = $6 AND address = $7 AND latitude = $8 AND longitude = $9`,
      [
        DEFAULT_SETTINGS.cityLabel,
        DEFAULT_SETTINGS.address,
        DEFAULT_SETTINGS.latitude,
        DEFAULT_SETTINGS.longitude,
        DEFAULT_SETTINGS.googleMapsUrl,
        LEGACY_DEFAULT_SETTINGS.cityLabel,
        LEGACY_DEFAULT_SETTINGS.address,
        LEGACY_DEFAULT_SETTINGS.latitude,
        LEGACY_DEFAULT_SETTINGS.longitude,
      ],
    )
  }

  async get(): Promise<StoreSettings> {
    await this.ensureDefaults()
    const row = await database.one<SettingsRow>('SELECT * FROM store_settings WHERE id = 1')
    return mapSettings(row!)
  }

  async update(raw: unknown): Promise<StoreSettings> {
    const input = parseWith(settingsSchema, raw)
    await this.ensureDefaults()
    const row = await database.one<SettingsRow>(
      `UPDATE store_settings SET
         city_label = $1,
         address = $2,
         operating_hours_id = $3,
         operating_hours_en = $4,
         latitude = $5,
         longitude = $6,
         google_maps_url = $7,
         updated_at = NOW()
       WHERE id = 1
       RETURNING *`,
      [
        input.cityLabel,
        input.address,
        input.operatingHoursId,
        input.operatingHoursEn,
        input.latitude,
        input.longitude,
        input.googleMapsUrl,
      ],
    )
    return mapSettings(row!)
  }

  async searchPlaces(rawQuery: unknown): Promise<GeoPlaceResult[]> {
    const { q } = parseWith(z.object({ q: z.string().trim().min(2).max(160) }), rawQuery)
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`
    try {
      const res = await fetch(url, { headers: NOMINATIM_HEADERS, signal: AbortSignal.timeout(5000) })
      if (res.ok) {
        const data = (await res.json()) as NominatimItem[]
        if (data.length > 0) {
          return data.map((item) => ({
            displayName: item.display_name,
            cityLabel: extractCityLabel(item.address),
            latitude: Number(Number(item.lat).toFixed(6)),
            longitude: Number(Number(item.lon).toFixed(6)),
          }))
        }
      }
    } catch {
      // Fall through to Open-Meteo geocoding fallback
    }

    try {
      const fallbackUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=id`
      const fbRes = await fetch(fallbackUrl, { signal: AbortSignal.timeout(5000) })
      if (!fbRes.ok) return []
      const fbJson = (await fbRes.json()) as { results?: OpenMeteoGeoItem[] }
      return (fbJson.results ?? []).map((r) => ({
        displayName: [r.name, r.admin2, r.admin1, r.country].filter(Boolean).join(', '),
        cityLabel: `${(r.admin2 || r.name).replace(/^(Kota|Kabupaten)\s+/i, '').toUpperCase()} BASECAMP`,
        latitude: Number(r.latitude.toFixed(6)),
        longitude: Number(r.longitude.toFixed(6)),
      }))
    } catch {
      return []
    }
  }

  async reverseGeocode(rawCoords: unknown): Promise<GeoPlaceResult | null> {
    const { lat, lon } = parseWith(
      z.object({
        lat: z.coerce.number().min(-90).max(90),
        lon: z.coerce.number().min(-180).max(180),
      }),
      rawCoords,
    )
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lon}`
    try {
      const res = await fetch(url, { headers: NOMINATIM_HEADERS, signal: AbortSignal.timeout(6000) })
      if (!res.ok) return null
      const item = (await res.json()) as NominatimItem
      if (!item?.display_name) return null
      return {
        displayName: item.display_name,
        cityLabel: extractCityLabel(item.address),
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lon.toFixed(6)),
      }
    } catch {
      return null
    }
  }
}()

function mapSettings(row: SettingsRow): StoreSettings {
  return {
    cityLabel: row.city_label,
    address: row.address,
    operatingHoursId: row.operating_hours_id,
    operatingHoursEn: row.operating_hours_en,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    googleMapsUrl: row.google_maps_url,
    updatedAt: toIso(row.updated_at),
  }
}

const settingsSchema = z.object({
  cityLabel: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(500),
  operatingHoursId: z.string().trim().min(3).max(120),
  operatingHoursEn: z.string().trim().min(3).max(120),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  googleMapsUrl: z.string().trim().url('Link Google Maps harus berupa URL valid (https://...)'),
})

function extractCityLabel(addr?: Record<string, string>) {
  if (!addr) return 'INDONESIA BASECAMP'
  const raw = addr.city || addr.town || addr.county || addr.regency || addr.state_district || addr.state || 'INDONESIA'
  const cleaned = raw.replace(/^(Kota|Kabupaten|Daerah Istimewa)\s+/i, '').trim()
  return `${cleaned.toUpperCase()} BASECAMP`
}

interface SettingsRow {
  id: number
  city_label: string
  address: string
  operating_hours_id: string
  operating_hours_en: string
  latitude: string | number
  longitude: string | number
  google_maps_url: string
  updated_at: Date
}

interface NominatimItem {
  lat: string
  lon: string
  display_name: string
  address?: Record<string, string>
}

export interface GeoPlaceResult {
  displayName: string
  cityLabel: string
  latitude: number
  longitude: number
}

interface OpenMeteoGeoItem {
  name: string
  latitude: number
  longitude: number
  admin1?: string
  admin2?: string
  country?: string
}
