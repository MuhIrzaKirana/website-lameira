import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, ExternalLink, LocateFixed, MapPin, Save, Search } from 'lucide-react'
import { settingsApi, type GeoPlaceOption } from '../../config/settingsApi'
import { storeConfig } from '../../config/storeConfig'
import { LocationMapPicker } from './LocationMapPicker'
import type { StoreSettings } from '../../interface'

export function AdminSettingsTab({ settings, onSettingsSaved }: AdminSettingsTabProps) {
  const [cityLabel, setCityLabel] = useState(settings.cityLabel)
  const [address, setAddress] = useState(settings.address)
  const [operatingHoursId, setOperatingHoursId] = useState(settings.operatingHoursId)
  const [operatingHoursEn, setOperatingHoursEn] = useState(settings.operatingHoursEn)
  const [latitude, setLatitude] = useState(String(settings.latitude))
  const [longitude, setLongitude] = useState(String(settings.longitude))
  const [googleMapsUrl, setGoogleMapsUrl] = useState(settings.googleMapsUrl)

  const [autoFillAddress, setAutoFillAddress] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GeoPlaceOption[]>([])
  const [searching, setSearching] = useState(false)
  const [resolvingAddress, setResolvingAddress] = useState(false)
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const reverseReqId = useRef(0)

  useEffect(() => {
    setCityLabel(settings.cityLabel)
    setAddress(settings.address)
    setOperatingHoursId(settings.operatingHoursId)
    setOperatingHoursEn(settings.operatingHoursEn)
    setLatitude(String(settings.latitude))
    setLongitude(String(settings.longitude))
    setGoogleMapsUrl(settings.googleMapsUrl)
  }, [settings])

  const numLat = Number.isFinite(Number(latitude)) ? Number(latitude) : settings.latitude
  const numLon = Number.isFinite(Number(longitude)) ? Number(longitude) : settings.longitude

  const applyMapCoordinates = async (nextLat: number, nextLon: number, presetPlace?: GeoPlaceOption) => {
    setLatitude(String(nextLat))
    setLongitude(String(nextLon))
    setGoogleMapsUrl(`https://www.google.com/maps?q=${nextLat.toFixed(6)},${nextLon.toFixed(6)}`)
    setFeedback(null)

    if (presetPlace) {
      if (autoFillAddress) {
        setAddress(presetPlace.displayName)
        setCityLabel(presetPlace.cityLabel)
      }
      return
    }

    if (!autoFillAddress) return
    const reqId = ++reverseReqId.current
    setResolvingAddress(true)
    try {
      const place = await settingsApi.reverseGeocode(nextLat, nextLon)
      if (reqId !== reverseReqId.current || !place) return
      setAddress(place.displayName)
      setCityLabel(place.cityLabel)
    } finally {
      if (reqId === reverseReqId.current) setResolvingAddress(false)
    }
  }

  const handleSearchPlace = async (e: FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim().length < 2) return
    setSearching(true)
    setFeedback(null)
    try {
      const results = await settingsApi.searchPlaces(searchQuery.trim())
      setSearchResults(results)
      if (results.length === 0) {
        setFeedback({ kind: 'err', text: 'Lokasi tidak ditemukan. Coba kata kunci kecamatan/kota atau geser pin langsung di peta.' })
      }
    } finally {
      setSearching(false)
    }
  }

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setFeedback({ kind: 'err', text: 'Browser ini tidak mendukung fitur GPS Geolocation.' })
      return
    }
    setLocating(true)
    setFeedback(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6))
        const nextLon = Number(pos.coords.longitude.toFixed(6))
        setLocating(false)
        applyMapCoordinates(nextLat, nextLon)
      },
      () => {
        setLocating(false)
        setFeedback({ kind: 'err', text: 'Izin akses lokasi ditolak. Silakan geser pin langsung pada peta.' })
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    try {
      const updated = await settingsApi.update({
        cityLabel: cityLabel.trim(),
        address: address.trim(),
        operatingHoursId: operatingHoursId.trim(),
        operatingHoursEn: operatingHoursEn.trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        googleMapsUrl: googleMapsUrl.trim(),
      })
      onSettingsSaved(updated)
      setFeedback({
        kind: 'ok',
        text: 'Lokasi Basecamp berhasil dipindahkan! Peta Footer, Navbar, dan link Google Maps sudah ikut berubah.',
      })
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan lokasi' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Interactive Draggable & Clickable Map */}
      <div className="lg:col-span-7 bg-surface border border-border-line rounded-md p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-line">
          <div>
            <h2 className="font-extrabold text-base text-ink flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-cta" />
              <span>Geser Pin Lokasi Basecamp di Peta</span>
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Tarik pin oranye ke titik baru atau klik langsung di peta — koordinat & alamat otomatis menyesuaikan.
            </p>
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={handleUseCurrentGps}
            className="px-3 py-1.5 rounded-md border border-pine text-pine hover:bg-pine-soft text-xs font-bold inline-flex items-center gap-1.5"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{locating ? 'Membaca GPS...' : 'Titik GPS Saya'}</span>
          </button>
        </div>

        <form onSubmit={handleSearchPlace} className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Loncat cepat ke daerah / jalan (contoh: Kaliurang Sleman, Malang)..."
                className="w-full pl-9 pr-3 py-2 rounded-md border border-border-line bg-stone-bg text-xs sm:text-sm focus:outline-none focus:border-pine"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 rounded-md bg-pine hover:bg-pine-dark text-white text-xs font-bold shrink-0"
            >
              {searching ? 'Mencari...' : 'Cari di Peta'}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="border border-border-line rounded-md bg-stone-bg divide-y divide-border-line max-h-44 overflow-y-auto">
              {searchResults.map((place) => (
                <button
                  key={`${place.latitude}-${place.longitude}`}
                  type="button"
                  onClick={() => {
                    applyMapCoordinates(place.latitude, place.longitude, place)
                    setSearchResults([])
                  }}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-pine-soft flex items-start justify-between gap-3"
                >
                  <span className="text-ink font-medium line-clamp-1">{place.displayName}</span>
                  <span className="font-mono text-[11px] text-pine shrink-0">Pilih →</span>
                </button>
              ))}
            </div>
          )}
        </form>

        <LocationMapPicker
          latitude={numLat}
          longitude={numLon}
          onPick={(nextLat, nextLon) => applyMapCoordinates(nextLat, nextLon)}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="flex items-center gap-2 font-semibold text-ink">
            <input
              type="checkbox"
              checked={autoFillAddress}
              onChange={(e) => setAutoFillAddress(e.target.checked)}
            />
            <span>Otomatis isi teks alamat & nama kota saat pin digeser</span>
          </label>
          {resolvingAddress ? (
            <span className="font-mono text-[11px] text-pine">Mengambil nama jalan dari titik pin...</span>
          ) : (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-pine hover:underline inline-flex items-center gap-1"
            >
              Buka Titik di Google Maps <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Right: Editable Address, Hours & Penalty Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-5 bg-surface border border-border-line rounded-md p-4 sm:p-5 space-y-4"
      >
        <div className="pb-3 border-b border-border-line">
          <h3 className="font-extrabold text-base text-ink">
            Detail Alamat & Aturan ({storeConfig.storeName})
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Sesuaikan detail nomor rumah/patokan bila diperlukan, lalu klik Simpan.
          </p>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-md text-xs font-medium border flex items-center gap-2 ${
              feedback.kind === 'ok'
                ? 'bg-rent-bg text-rent-fg border-green-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {feedback.kind === 'ok' && <Check className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <label className="block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">Label Kota / Cabang (Navbar) *</span>
          <input
            type="text"
            required
            value={cityLabel}
            onChange={(e) => setCityLabel(e.target.value.toUpperCase())}
            className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-xs sm:text-sm"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">Alamat Lengkap Basecamp *</span>
          <textarea
            rows={3}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-xs sm:text-sm"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-xs font-semibold text-ink-muted block mb-1">Latitude *</span>
            <input
              type="number"
              step="0.000001"
              min="-90"
              max="90"
              required
              value={latitude}
              onChange={(e) => {
                setLatitude(e.target.value)
                const v = Number(e.target.value)
                if (Number.isFinite(v)) {
                  setGoogleMapsUrl(`https://www.google.com/maps?q=${v.toFixed(6)},${numLon.toFixed(6)}`)
                }
              }}
              className="w-full px-2.5 py-1.5 rounded-md border border-border-line bg-stone-bg font-mono text-xs"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink-muted block mb-1">Longitude *</span>
            <input
              type="number"
              step="0.000001"
              min="-180"
              max="180"
              required
              value={longitude}
              onChange={(e) => {
                setLongitude(e.target.value)
                const v = Number(e.target.value)
                if (Number.isFinite(v)) {
                  setGoogleMapsUrl(`https://www.google.com/maps?q=${numLat.toFixed(6)},${v.toFixed(6)}`)
                }
              }}
              className="w-full px-2.5 py-1.5 rounded-md border border-border-line bg-stone-bg font-mono text-xs"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">Link Google Maps *</span>
          <input
            type="url"
            required
            value={googleMapsUrl}
            onChange={(e) => setGoogleMapsUrl(e.target.value)}
            className="w-full px-3 py-1.5 rounded-md border border-border-line bg-stone-bg font-mono text-xs"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-xs font-semibold text-ink-muted block mb-1">Jam Operasional (ID) *</span>
            <input
              type="text"
              required
              value={operatingHoursId}
              onChange={(e) => setOperatingHoursId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-border-line bg-stone-bg font-mono text-xs"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink-muted block mb-1">Operating Hours (EN) *</span>
            <input
              type="text"
              required
              value={operatingHoursEn}
              onChange={(e) => setOperatingHoursEn(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-border-line bg-stone-bg font-mono text-xs"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 px-4 rounded-md bg-amber-cta hover:bg-amber-hover disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Lokasi Basecamp'}</span>
        </button>
      </form>
    </div>
  )
}

interface AdminSettingsTabProps {
  settings: StoreSettings
  onSettingsSaved: (next: StoreSettings) => void
}
