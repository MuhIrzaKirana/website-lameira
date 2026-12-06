import { httpClient } from '../lib/httpClient'
import type { Mountain, WeatherScanResult } from '../interface'

export const weatherApi = new class WeatherApi {
  mountains() {
    return httpClient.get<Mountain[]>('/api/mountains')
  }

  scan(params: { lat: number; lon: number; elevation: number; days?: number }) {
    return httpClient.get<WeatherScanResult>('/api/weather/scan', params)
  }

  googleMapsVerifyUrl(lat: number, lon: number) {
    return `https://www.google.com/maps?q=${lat.toFixed(5)},${lon.toFixed(5)}`
  }
}()
