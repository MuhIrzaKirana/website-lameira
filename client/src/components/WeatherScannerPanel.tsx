import { useEffect, useState, type FormEvent } from 'react'
import { CloudRain, Compass, Droplets, ExternalLink, RefreshCw, Thermometer, Wind } from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import { formatDateShort } from '../lib/format'
import { weatherApi } from '../weather/weatherApi'
import type { Mountain, WeatherScanResult, WetClothingRisk } from '../interface'

export function WeatherScannerPanel({ mountains: propMountains }: { mountains?: Mountain[] }) {
  const { locale, t } = useI18n()
  const [mountains, setMountains] = useState<Mountain[]>(propMountains ?? [])
  const [selectedId, setSelectedId] = useState<string>('preset-0')
  const [lat, setLat] = useState<string>('-7.1870')
  const [lon, setLon] = useState<string>('109.9220')
  const [elevation, setElevation] = useState<string>('2565')
  const [days, setDays] = useState<number>(3)
  const [result, setResult] = useState<WeatherScanResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (propMountains && propMountains.length > 0) {
      setMountains(propMountains)
      return
    }
    weatherApi
      .mountains()
      .then((list) => {
        setMountains(list)
        if (list.length > 0) {
          const prau = list.find((m) => m.name.includes('Prau')) ?? list[0]
          setSelectedId(String(prau.id))
          setLat(String(prau.latitude))
          setLon(String(prau.longitude))
          setElevation(String(prau.elevationMasl))
        }
      })
      .catch(() => undefined)
  }, [propMountains])

  const runScan = async (targetLat: number, targetLon: number, targetElev: number, targetDays: number) => {
    setLoading(true)
    setError(null)
    try {
      const data = await weatherApi.scan({
        lat: targetLat,
        lon: targetLon,
        elevation: targetElev,
        days: targetDays,
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat prakiraan cuaca')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const parsedLat = Number(lat)
    const parsedLon = Number(lon)
    const parsedElev = Number(elevation)
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLon) || Number.isNaN(parsedElev)) return
    runScan(parsedLat, parsedLon, parsedElev, days)
    // Initial scan on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSelectMountain = (value: string) => {
    setSelectedId(value)
    if (value === 'custom') return
    const found = mountains.find((m) => String(m.id) === value)
    if (!found) return
    setLat(String(found.latitude))
    setLon(String(found.longitude))
    setElevation(String(found.elevationMasl))
    runScan(found.latitude, found.longitude, found.elevationMasl, days)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    runScan(Number(lat), Number(lon), Number(elevation), days)
  }

  const numericLat = Number(lat) || 0
  const numericLon = Number(lon) || 0

  return (
    <div className="bg-surface border border-border-line rounded-lg p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border-line">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-ink">{t.weatherHeading}</h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t.weatherSub}</p>
        </div>
        <a
          href={weatherApi.googleMapsVerifyUrl(numericLat, numericLon)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border-line bg-stone-bg hover:border-pine text-xs font-semibold text-pine shrink-0"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{locale === 'id' ? 'Verifikasi Titik di Google Maps' : 'Verify Point on Google Maps'}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <label className="lg:col-span-4 block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">
            {locale === 'id' ? 'Pilih Gunung / Titik Kustom' : 'Select Mountain / Custom Point'}
          </span>
          <select
            value={selectedId}
            onChange={(e) => handleSelectMountain(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm font-medium focus:outline-none focus:border-pine"
          >
            {mountains.map((m) => (
              <option key={m.id} value={String(m.id)}>
                {m.name} ({m.elevationMasl} m ASL — {m.province})
              </option>
            ))}
            <option value="custom">
              {locale === 'id' ? 'Koordinat Kustom (Latitude / Longitude)' : 'Custom Coordinates (Lat / Lon)'}
            </option>
          </select>
        </label>

        <label className="lg:col-span-2 block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">Latitude</span>
          <input
            type="number"
            step="0.0001"
            min="-90"
            max="90"
            required
            value={lat}
            onChange={(e) => {
              setSelectedId('custom')
              setLat(e.target.value)
            }}
            className="w-full px-2.5 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm"
          />
        </label>

        <label className="lg:col-span-2 block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">Longitude</span>
          <input
            type="number"
            step="0.0001"
            min="-180"
            max="180"
            required
            value={lon}
            onChange={(e) => {
              setSelectedId('custom')
              setLon(e.target.value)
            }}
            className="w-full px-2.5 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm"
          />
        </label>

        <label className="lg:col-span-2 block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">
            {locale === 'id' ? 'Elevasi (m ASL)' : 'Elevation (m ASL)'}
          </span>
          <input
            type="number"
            min="0"
            max="9000"
            required
            value={elevation}
            onChange={(e) => setElevation(e.target.value)}
            className="w-full px-2.5 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm"
          />
        </label>

        <div className="lg:col-span-2 flex gap-2">
          <label className="w-20 block">
            <span className="text-xs font-semibold text-ink-muted block mb-1">
              {locale === 'id' ? 'Hari' : 'Days'}
            </span>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full px-2 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm"
            >
              {[1, 3, 5, 7].map((d) => (
                <option key={d} value={d}>
                  {d}d
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-2 px-3 rounded-md bg-pine hover:bg-pine-dark text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{locale === 'id' ? 'Pindai' : 'Scan'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-md border border-border-line bg-stone-bg space-y-1">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{locale === 'id' ? 'Suhu Aktual' : 'Actual Temp'}</span>
                <Thermometer className="w-4 h-4 text-pine" />
              </div>
              <p className="font-mono font-bold text-2xl text-ink">{result.actualTempC}°C</p>
              <p className="font-mono text-[11px] text-ink-muted">
                Elevasi: {result.elevationMasl} m ASL
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-border-line bg-stone-bg space-y-1">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{locale === 'id' ? 'Real-Feel (Angin Basah)' : 'Real-Feel (Wind Chill)'}</span>
                <Wind className="w-4 h-4 text-amber-cta" />
              </div>
              <p className="font-mono font-bold text-2xl text-ink">Real-Feel: {result.realFeelC}°C</p>
              <p className="font-mono text-[11px] text-ink-muted">
                {locale === 'id' ? 'Angin' : 'Wind'}: {result.windSpeedKmh} km/h
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-border-line bg-stone-bg space-y-1">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{locale === 'id' ? 'Peluang & Curah Hujan' : 'Rain Chance & Rate'}</span>
                <CloudRain className="w-4 h-4 text-buy-fg" />
              </div>
              <p className="font-mono font-bold text-2xl text-ink">{result.rainProbabilityPercent}%</p>
              <p className="font-mono text-[11px] text-ink-muted">
                {locale === 'id' ? 'Intensitas' : 'Precipitation'}: {result.precipitationMmPerHour} mm/h
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-border-line bg-stone-bg space-y-1">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{locale === 'id' ? 'Kelembapan & Risiko Baju Basah' : 'Humidity & Wet-Gear Risk'}</span>
                <Droplets className="w-4 h-4 text-pine" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono font-bold text-2xl text-ink">{result.humidityPercent}%</p>
                <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${riskBadgeClass(result.wetClothingRisk)}`}>
                  {result.wetClothingRisk}
                </span>
              </div>
              <p className="text-[11px] text-ink-muted">
                {result.wetClothingRisk === 'TINGGI'
                  ? locale === 'id'
                    ? 'Wajib ponco/raincoat, drybag & baselayer ganti'
                    : 'Pack rain poncho, drybag & spare dry baselayer'
                  : result.wetClothingRisk === 'SEDANG'
                    ? locale === 'id'
                      ? 'Siapkan jas hujan & pelindung carrier'
                      : 'Keep raincover & shell jacket accessible'
                    : locale === 'id'
                      ? 'Kondisi relatif kering, tetap bawa windbreaker'
                      : 'Relatively dry, bring windproof shell'}
              </p>
            </div>
          </div>

          {result.daily.length > 0 && (
            <div className="overflow-x-auto border border-border-line rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-stone-bg border-b border-border-line text-ink-muted">
                  <tr>
                    <th className="py-2 px-3 font-semibold">{locale === 'id' ? 'Tanggal' : 'Date'}</th>
                    <th className="py-2 px-3 font-semibold">{locale === 'id' ? 'Min / Maks' : 'Min / Max'}</th>
                    <th className="py-2 px-3 font-semibold">Real-Feel Min</th>
                    <th className="py-2 px-3 font-semibold">{locale === 'id' ? 'Peluang Hujan' : 'Rain Prob.'}</th>
                    <th className="py-2 px-3 font-semibold">{locale === 'id' ? 'Angin Maks' : 'Max Wind'}</th>
                    <th className="py-2 px-3 font-semibold">{locale === 'id' ? 'Risiko Basah' : 'Wet Risk'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-line">
                  {result.daily.map((d) => (
                    <tr key={d.date} className="hover:bg-stone-bg/60">
                      <td className="py-2 px-3 font-medium text-ink">{formatDateShort(d.date, locale)}</td>
                      <td className="py-2 px-3 font-mono">
                        {d.tempMinC}°C / {d.tempMaxC}°C
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold">{d.realFeelMinC}°C</td>
                      <td className="py-2 px-3 font-mono">
                        {d.rainProbabilityPercent}% ({d.precipitationSumMm} mm)
                      </td>
                      <td className="py-2 px-3 font-mono">{d.windSpeedMaxKmh} km/h</td>
                      <td className="py-2 px-3">
                        <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${riskBadgeClass(d.wetClothingRisk)}`}>
                          {d.wetClothingRisk}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function riskBadgeClass(risk: WetClothingRisk) {
  if (risk === 'TINGGI') return 'bg-red-100 text-red-800 border border-red-200'
  if (risk === 'SEDANG') return 'bg-amber-100 text-amber-800 border border-amber-200'
  return 'bg-rent-bg text-rent-fg border border-green-200'
}
