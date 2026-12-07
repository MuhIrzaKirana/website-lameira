import { storeConfig } from './storeConfig'
import { httpClient } from '../lib/httpClient'
import type { StoreSettings } from '../interface'

const SETTINGS_CACHE_KEY = 'lmr_store_settings_v1'

export const FALLBACK_STORE_SETTINGS: StoreSettings = {
  cityLabel: 'PEKALONGAN BASECAMP',
  address: storeConfig.address,
  operatingHoursId: storeConfig.operatingHoursId,
  operatingHoursEn: storeConfig.operatingHoursEn,
  latitude: storeConfig.basecampCoords.lat,
  longitude: storeConfig.basecampCoords.lon,
  googleMapsUrl: storeConfig.googleMapsUrl,
  updatedAt: '',
}

export const settingsApi = new class SettingsApi {
  get() {
    return httpClient.get<StoreSettings>('/api/settings').then((settings) => {
      cacheSettings(settings)
      return settings
    })
  }

  update(input: Omit<StoreSettings, 'updatedAt'>) {
    return httpClient.put<StoreSettings>('/api/admin/settings', input).then((settings) => {
      cacheSettings(settings)
      return settings
    })
  }

  getCached() {
    try {
      const raw = localStorage.getItem(SETTINGS_CACHE_KEY)
      if (raw) {
        const cached = { ...FALLBACK_STORE_SETTINGS, ...JSON.parse(raw) } as StoreSettings
        if (cached.cityLabel === 'YOGYAKARTA BASECAMP' && cached.address.includes('Yogyakarta')) {
          localStorage.removeItem(SETTINGS_CACHE_KEY)
          return FALLBACK_STORE_SETTINGS
        }
        return cached
      }
    } catch {
      // Ignore invalid or unavailable browser storage and use the current default.
    }
    return FALLBACK_STORE_SETTINGS
  }

  searchPlaces(q: string) {
    return httpClient.get<GeoPlaceOption[]>('/api/admin/settings/geocode', { q })
  }

  reverseGeocode(lat: number, lon: number) {
    return httpClient.get<GeoPlaceOption | null>('/api/admin/settings/reverse-geocode', { lat, lon })
  }

  buildOsmEmbedUrl(lat: number, lon: number) {
    const dLon = 0.006
    const dLat = 0.0045
    const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat]
      .map((n) => n.toFixed(5))
      .join('%2C')
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)}%2C${lon.toFixed(5)}`
  }
}()

function cacheSettings(settings: StoreSettings) {
  try {
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore unavailable browser storage.
  }
}

export interface GeoPlaceOption {
  displayName: string
  cityLabel: string
  latitude: number
  longitude: number
}
