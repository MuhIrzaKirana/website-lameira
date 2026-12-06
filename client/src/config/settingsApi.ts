import { storeConfig } from './storeConfig'
import { httpClient } from '../lib/httpClient'
import type { StoreSettings } from '../interface'

export const FALLBACK_STORE_SETTINGS: StoreSettings = {
  cityLabel: 'YOGYAKARTA BASECAMP',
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
    return httpClient.get<StoreSettings>('/api/settings')
  }

  update(input: Omit<StoreSettings, 'updatedAt'>) {
    return httpClient.put<StoreSettings>('/api/admin/settings', input)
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

export interface GeoPlaceOption {
  displayName: string
  cityLabel: string
  latitude: number
  longitude: number
}
