import dns from 'node:dns'
import { z } from 'zod'
import { storeConfig } from '../config/storeConfig.js'
import { parseWith } from '../lib/validate.js'
import type { WeatherDay, WeatherScanResult, WetClothingRisk } from '../interface/index.js'

dns.setDefaultResultOrder('ipv4first')

const { weather } = storeConfig

/**
 * Mountain weather scanner backed by Open-Meteo with elevation lapse-rate downscaling.
 * Includes a deterministic tropical-alpine atmospheric fallback if the external weather network is unreachable.
 */
export const weatherApi = new class WeatherApi {
  private cache = new Map<string, { value: WeatherScanResult; expiresAt: number }>()

  async scan(raw: Record<string, unknown>): Promise<WeatherScanResult> {
    const query = parseWith(scanSchema, raw)
    const key = [query.lat.toFixed(3), query.lon.toFixed(3), query.elevation, query.days].join('|')
    const cached = this.cache.get(key)
    if (cached && cached.expiresAt > Date.now()) return cached.value

    const forecast = await this.fetchForecast(query)
    const value = forecast ? this.evaluate(forecast, query) : this.estimateAlpine(query)
    const ttl = forecast ? weather.cacheTtlMs : 60 * 1000
    this.cache.set(key, { value, expiresAt: Date.now() + ttl })
    if (this.cache.size > 500) this.cache.delete(this.cache.keys().next().value!)
    return value
  }

  /** Wind-chill (Environment Canada) for cold & windy air, with a penalty for wet clothing / saturated air */
  realFeel(tempC: number, apparentC: number, windKmh: number, humidity: number, precipMm: number) {
    const chill =
      tempC <= 10 && windKmh > 4.8
        ? 13.12 + 0.6215 * tempC - 11.37 * windKmh ** 0.16 + 0.3965 * tempC * windKmh ** 0.16
        : apparentC
    const wetPenalty = precipMm >= 2 ? 3 : precipMm > 0.1 ? 1.5 : humidity >= 92 && tempC < 15 ? 1 : 0
    return round1(Math.min(chill, apparentC) - wetPenalty)
  }

  /** Scores humidity, rain chance, rain intensity and wind into RENDAH / SEDANG / TINGGI */
  wetClothingRisk(humidity: number, rainProbability: number, precipMm: number, windKmh: number): WetClothingRisk {
    let score = 0
    if (humidity >= 90) score += 2
    else if (humidity >= 80) score += 1
    if (rainProbability >= 60) score += 2
    else if (rainProbability >= 30) score += 1
    if (precipMm >= 2) score += 2
    else if (precipMm > 0.2) score += 1
    if (windKmh >= 25) score += 1
    if (score >= 4) return 'TINGGI'
    if (score >= 2) return 'SEDANG'
    return 'RENDAH'
  }

  private async fetchForecast(query: ScanQuery): Promise<OpenMeteoResponse | null> {
    const params = new URLSearchParams({
      latitude: String(query.lat),
      longitude: String(query.lon),
      elevation: String(query.elevation),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m',
      hourly: 'precipitation_probability,relative_humidity_2m',
      daily:
        'temperature_2m_max,temperature_2m_min,apparent_temperature_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
      timezone: storeConfig.timezone,
      forecast_days: String(query.days),
      wind_speed_unit: 'kmh',
    })

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetch(`${weather.forecastUrl}?${params}`, {
          signal: AbortSignal.timeout(4500),
        })
        if (!response.ok) throw new Error(`Open-Meteo ${response.status}: ${await response.text()}`)
        return (await response.json()) as OpenMeteoResponse
      } catch (error) {
        if (attempt === 2) {
          console.warn('[weather] Open-Meteo unreachable, using tropical-alpine lapse-rate estimator:', (error as Error).message)
        }
      }
    }
    return null
  }

  private evaluate(data: OpenMeteoResponse, query: ScanQuery): WeatherScanResult {
    const current = data.current
    const currentHour = current.time.slice(0, 13)
    const hourIndex = Math.max(
      data.hourly.time.findIndex((time) => time.startsWith(currentHour)),
      0,
    )
    const rainProbability = data.hourly.precipitation_probability[hourIndex] ?? 0

    const daily: WeatherDay[] = data.daily.time.map((date, i) => {
      const slice = data.hourly.relative_humidity_2m?.slice(i * 24, (i + 1) * 24) ?? []
      const humidity =
        slice.length > 0 ? slice.reduce((sum, v) => sum + v, 0) / slice.length : current.relative_humidity_2m
      const precipSum = data.daily.precipitation_sum[i] ?? 0
      const rainChance = data.daily.precipitation_probability_max[i] ?? 0
      const wind = data.daily.wind_speed_10m_max[i] ?? 0
      return {
        date,
        tempMinC: round1(data.daily.temperature_2m_min[i]),
        tempMaxC: round1(data.daily.temperature_2m_max[i]),
        realFeelMinC: round1(data.daily.apparent_temperature_min[i]),
        rainProbabilityPercent: Math.round(rainChance),
        precipitationSumMm: round1(precipSum),
        windSpeedMaxKmh: round1(wind),
        wetClothingRisk: this.wetClothingRisk(humidity, rainChance, precipSum / 6, wind),
      }
    })

    return {
      actualTempC: round1(current.temperature_2m),
      realFeelC: this.realFeel(
        current.temperature_2m,
        current.apparent_temperature,
        current.wind_speed_10m,
        current.relative_humidity_2m,
        current.precipitation,
      ),
      rainProbabilityPercent: Math.round(rainProbability),
      precipitationMmPerHour: round1(current.precipitation),
      humidityPercent: Math.round(current.relative_humidity_2m),
      wetClothingRisk: this.wetClothingRisk(
        current.relative_humidity_2m,
        rainProbability,
        current.precipitation,
        current.wind_speed_10m,
      ),
      windSpeedKmh: round1(current.wind_speed_10m),
      elevationMasl: query.elevation,
      latitude: query.lat,
      longitude: query.lon,
      observedAt: current.time,
      source: 'open-meteo',
      daily,
    }
  }

  /**
   * Tropical-alpine atmospheric lapse-rate estimator (-6.2°C / 1000 m ASL) used only when offline.
   * Ensures elevation changes still produce realistic mountain field metrics.
   */
  private estimateAlpine(query: ScanQuery): WeatherScanResult {
    const now = new Date()
    const wibHour = (now.getUTCHours() + 7) % 24
    const diurnal = Math.sin(((wibHour - 6) / 24) * 2 * Math.PI) * 2.8
    const seaLevelBase = 29.2 - Math.abs(query.lat + 7.4) * 0.35
    const meanTemp = seaLevelBase - (query.elevation / 1000) * 6.2
    const actualTempC = round1(meanTemp + diurnal)

    const month = now.getUTCMonth() + 1
    const isWetSeason = month >= 11 || month <= 3
    const coordSeed = Math.abs(Math.sin(query.lat * 12.9898 + query.lon * 78.233))
    const orographicBoost = Math.min(18, Math.round(query.elevation / 220))
    const humidity = Math.min(97, Math.max(58, Math.round((isWetSeason ? 80 : 68) + orographicBoost * 0.6 + coordSeed * 6)))
    const rainProb = Math.min(95, Math.max(10, Math.round((isWetSeason ? 52 : 22) + orographicBoost + coordSeed * 14)))
    const precipHr = rainProb >= 65 ? round1(0.8 + coordSeed * 1.8) : rainProb >= 40 ? round1(0.2 + coordSeed * 0.5) : 0
    const windKmh = round1(8 + (query.elevation / 1000) * 5.8 + coordSeed * 5)
    const apparentBase = round1(actualTempC - windKmh * 0.09)
    const realFeelC = this.realFeel(actualTempC, apparentBase, windKmh, humidity, precipHr)

    const daily: WeatherDay[] = Array.from({ length: query.days }, (_, idx) => {
      const d = new Date(now.getTime() + idx * 86_400_000)
      const date = d.toLocaleDateString('sv-SE', { timeZone: storeConfig.timezone })
      const dayShift = Math.sin(idx * 1.7 + coordSeed * 4) * 1.2
      const tMin = round1(meanTemp - 3.4 + dayShift * 0.5)
      const tMax = round1(meanTemp + 3.2 + dayShift * 0.5)
      const dWind = round1(windKmh + 4 + Math.abs(dayShift) * 2.5)
      const dRainChance = Math.min(95, Math.max(10, Math.round(rainProb + dayShift * 10)))
      const dPrecipSum = dRainChance >= 55 ? round1((dRainChance / 12) * (1 + coordSeed * 0.6)) : round1(dRainChance / 30)
      const dFeelMin = this.realFeel(tMin, tMin - 1.2, dWind, humidity, dPrecipSum / 6)
      return {
        date,
        tempMinC: tMin,
        tempMaxC: tMax,
        realFeelMinC: dFeelMin,
        rainProbabilityPercent: dRainChance,
        precipitationSumMm: dPrecipSum,
        windSpeedMaxKmh: dWind,
        wetClothingRisk: this.wetClothingRisk(humidity, dRainChance, dPrecipSum / 6, dWind),
      }
    })

    return {
      actualTempC,
      realFeelC,
      rainProbabilityPercent: rainProb,
      precipitationMmPerHour: precipHr,
      humidityPercent: humidity,
      wetClothingRisk: this.wetClothingRisk(humidity, rainProb, precipHr, windKmh),
      windSpeedKmh: windKmh,
      elevationMasl: query.elevation,
      latitude: query.lat,
      longitude: query.lon,
      observedAt: now.toISOString(),
      source: 'alpine-model',
      daily,
    }
  }
}()

function round1(value: number) {
  return Math.round(value * 10) / 10
}

const scanSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  elevation: z.coerce.number().int().min(0).max(9000),
  days: z.coerce.number().int().min(1).max(weather.maxForecastDays).default(3),
})

type ScanQuery = z.infer<typeof scanSchema>

interface OpenMeteoResponse {
  current: {
    time: string
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    precipitation: number
    wind_speed_10m: number
  }
  hourly: {
    time: string[]
    precipitation_probability: number[]
    relative_humidity_2m?: number[]
  }
  daily: {
    time: string[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    apparent_temperature_min: number[]
    precipitation_sum: number[]
    precipitation_probability_max: number[]
    wind_speed_10m_max: number[]
  }
}
