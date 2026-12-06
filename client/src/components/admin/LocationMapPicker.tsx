import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const TILES = {
  voyager: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
} as const

const BASECAMP_PIN_ICON = L.divIcon({
  className: 'lameira-pin-icon',
  iconSize: [40, 48],
  iconAnchor: [20, 46],
  html: `
    <div style="display:flex;flex-direction:column;align-items:center;cursor:grab;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.32))">
      <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 2C10.06 2 2 10.06 2 20C2 32.25 20 46 20 46C20 46 38 32.25 38 20C38 10.06 29.94 2 20 2Z" fill="#D97706" stroke="#181C19" stroke-width="2.5"/>
        <circle cx="20" cy="19" r="9" fill="#1B4332" stroke="#FFFFFF" stroke-width="2"/>
        <path d="M14.5 22.5L18.8 15L21.5 19.2L23.2 17L26 22.5H14.5Z" fill="#FFFFFF"/>
      </svg>
    </div>
  `,
})

export function LocationMapPicker({ latitude, longitude, onPick }: LocationMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const tileRef = useRef<L.TileLayer | null>(null)
  const onPickRef = useRef(onPick)
  const [tileMode, setTileMode] = useState<'voyager' | 'osm'>('voyager')

  onPickRef.current = onPick

  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    const map = L.map(el, {
      center: [latitude, longitude],
      zoom: 16,
      scrollWheelZoom: true,
    })

    const tile = L.tileLayer(TILES[tileMode].url, {
      attribution: TILES[tileMode].attribution,
      maxZoom: 19,
    }).addTo(map)

    const marker = L.marker([latitude, longitude], {
      draggable: true,
      autoPan: true,
      icon: BASECAMP_PIN_ICON,
    }).addTo(map)

    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      onPickRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)))
    })

    map.on('click', (evt: L.LeafletMouseEvent) => {
      const nextLat = Number(evt.latlng.lat.toFixed(6))
      const nextLon = Number(evt.latlng.lng.toFixed(6))
      marker.setLatLng([nextLat, nextLon])
      onPickRef.current(nextLat, nextLon)
    })

    mapRef.current = map
    markerRef.current = marker
    tileRef.current = tile

    const resizeTimer = setTimeout(() => map.invalidateSize(), 150)
    return () => {
      clearTimeout(resizeTimer)
      map.remove()
      mapRef.current = null
      markerRef.current = null
      tileRef.current = null
    }
    // Mount map once; coordinate updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const marker = markerRef.current
    if (!map || !marker) return
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return

    const current = marker.getLatLng()
    const moved = Math.abs(current.lat - latitude) > 0.00001 || Math.abs(current.lng - longitude) > 0.00001
    if (!moved) return

    marker.setLatLng([latitude, longitude])
    map.panTo([latitude, longitude], { animate: true })
  }, [latitude, longitude])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileRef.current) map.removeLayer(tileRef.current)
    tileRef.current = L.tileLayer(TILES[tileMode].url, {
      attribution: TILES[tileMode].attribution,
      maxZoom: 19,
    }).addTo(map)
  }, [tileMode])

  return (
    <div className="isolate relative z-0 rounded-md overflow-hidden border border-border-line bg-stone-bg">
      <div ref={containerRef} className="w-full h-80 sm:h-96" />

      <div className="absolute top-2.5 right-2.5 z-[500] flex items-center gap-1 bg-surface/95 border border-border-line rounded-md p-1">
        <button
          type="button"
          onClick={() => setTileMode('voyager')}
          className={`px-2 py-1 rounded text-[11px] font-bold ${
            tileMode === 'voyager' ? 'bg-pine text-white' : 'text-ink hover:bg-stone-bg'
          }`}
        >
          Peta Jelas
        </button>
        <button
          type="button"
          onClick={() => setTileMode('osm')}
          className={`px-2 py-1 rounded text-[11px] font-bold ${
            tileMode === 'osm' ? 'bg-pine text-white' : 'text-ink hover:bg-stone-bg'
          }`}
        >
          OSM Detail
        </button>
      </div>

      <div className="px-3 py-2 bg-pine text-white text-xs flex flex-wrap items-center justify-between gap-2">
        <span>
          Geser <strong>pin oranye</strong> atau <strong>klik titik mana saja</strong> di peta untuk memindah lokasi.
        </span>
        <span className="font-mono text-[11px] text-amber-300">
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </span>
      </div>
    </div>
  )
}

interface LocationMapPickerProps {
  latitude: number
  longitude: number
  onPick: (lat: number, lon: number) => void
}
