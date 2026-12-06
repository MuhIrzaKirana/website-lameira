import { useEffect, useState } from 'react'
import { Calendar, MessageCircle, Mountain, Users } from 'lucide-react'
import { storeConfig } from '../config/storeConfig'
import { contentApi } from '../content/contentApi'
import { useI18n } from '../i18n/i18n'
import { buildWhatsappDirectUrl, formatDateShort, formatRupiah } from '../lib/format'
import type { OpenTrip, TripStatus } from '../interface'

export function TripsPage() {
  const { locale } = useI18n()
  const [trips, setTrips] = useState<OpenTrip[]>([])
  const [filter, setFilter] = useState<'all' | TripStatus>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    contentApi
      .trips()
      .then(setTrips)
      .catch(() => setTrips([]))
      .finally(() => setLoading(false))
  }, [])

  const visible = filter === 'all' ? trips : trips.filter((t) => t.status === filter)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-block font-mono text-xs font-bold text-pine bg-pine-soft border border-pine/20 px-2.5 py-0.5 rounded mb-2">
            JADWAL EKSPEDISI TERBUKA • TRIP SOON
          </span>
          <h1 className="text-2xl font-extrabold text-ink">
            {locale === 'id' ? 'Info Open Trip & Jadwal Keberangkatan' : 'Open Trip Departures & Schedule'}
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            {locale === 'id'
              ? `Berangkat bersama tim guide ${storeConfig.storeName} lengkap dengan tenda kelompok, alat masak, dan dokumentasi.`
              : `Join guided ${storeConfig.storeName} departures inclusive of shared tents, group cooksets, and trail support.`}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { key: 'all', label: locale === 'id' ? 'Semua' : 'All' },
              { key: 'available', label: 'Available' },
              { key: 'soon', label: 'Coming Soon' },
              { key: 'full', label: 'Full' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border ${
                filter === tab.key
                  ? 'bg-pine text-white border-pine'
                  : 'bg-surface text-ink border-border-line hover:border-pine'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 rounded-md border border-border-line bg-surface animate-pulse" />
          ))}
        </div>
      ) : (
        visible.length === 0 ? (
          <div className="bg-surface border border-border-line rounded-xl px-6 py-16 text-center">
            <Mountain className="w-10 h-10 text-pine mx-auto mb-3" />
            <h2 className="text-lg font-extrabold text-ink">
              {locale === 'id' ? 'Belum ada jadwal Trip SOON' : 'No Trip SOON schedules yet'}
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              {locale === 'id'
                ? 'Jadwal ekspedisi akan ditampilkan di sini setelah tersedia.'
                : 'Expedition schedules will appear here when available.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((trip) => {
            const seatsLeft = Math.max(0, trip.quotaTotal - trip.quotaBooked)
            const fillPct = Math.min(100, Math.round((trip.quotaBooked / Math.max(1, trip.quotaTotal)) * 100))
            const waText = `Halo ${storeConfig.storeName}, saya tertarik daftar *${trip.title}* (${trip.mountainName} — ${trip.departureDate}). Apakah kuota masih tersedia?`

            return (
              <article
                key={trip.id}
                className="bg-surface border border-border-line rounded-md p-4 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-pine">
                      <Mountain className="w-3.5 h-3.5" />
                      {trip.mountainName}
                    </span>
                    <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${tripBadgeClass(trip.status)}`}>
                      {tripStatusLabel(trip.status)}
                    </span>
                  </div>

                  <h2 className="font-extrabold text-base text-ink">{trip.title}</h2>

                  <div className="space-y-1.5 text-xs text-ink-muted">
                    <p className="flex items-center gap-2 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-pine" />
                      <span>
                        {formatDateShort(trip.departureDate, locale)} • {trip.durationText}
                      </span>
                    </p>
                    <p className="flex items-center gap-2 font-mono">
                      <Users className="w-3.5 h-3.5 text-pine" />
                      <span>
                        {locale === 'id' ? 'Kuota Terisi:' : 'Seats Booked:'} {trip.quotaBooked}/{trip.quotaTotal} (
                        {seatsLeft} {locale === 'id' ? 'sisa' : 'left'})
                      </span>
                    </p>
                  </div>

                  <div className="w-full h-2 rounded bg-stone-bg border border-border-line overflow-hidden">
                    <div className="h-full bg-pine" style={{ width: `${fillPct}%` }} />
                  </div>
                </div>

                <div className="pt-3 border-t border-border-line flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-ink-muted block">
                      {locale === 'id' ? 'Estimasi Biaya' : 'Est. Fee'}
                    </span>
                    <span className="font-mono font-bold text-base text-ink">{formatRupiah(trip.pricePerPax)}</span>
                    <span className="font-mono text-xs text-ink-muted">/pax</span>
                  </div>

                  <a
                    href={buildWhatsappDirectUrl(waText)}
                    target="_blank"
                    rel="noreferrer"
                    className={`px-3.5 py-2 rounded-md text-xs font-bold inline-flex items-center gap-1.5 ${
                      trip.status === 'full'
                        ? 'bg-stone-bg border border-border-line text-ink-muted'
                        : 'bg-amber-cta hover:bg-amber-hover text-white'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>
                      {trip.status === 'available'
                        ? locale === 'id'
                          ? 'Daftar via WA'
                          : 'Book via WA'
                        : trip.status === 'soon'
                          ? locale === 'id'
                            ? 'Tanya Jadwal'
                            : 'Notify Me'
                          : 'Waiting List'}
                    </span>
                  </a>
                </div>
              </article>
            )
            })}
          </div>
        )
      )}
    </div>
  )
}

function tripStatusLabel(status: TripStatus) {
  if (status === 'available') return 'AVAILABLE'
  if (status === 'soon') return 'COMING SOON'
  return 'FULL BOOKED'
}

function tripBadgeClass(status: TripStatus) {
  if (status === 'available') return 'bg-rent-bg text-rent-fg border border-green-200'
  if (status === 'soon') return 'bg-buy-bg text-buy-fg border border-blue-200'
  return 'bg-stone-bg text-ink-muted border border-border-line'
}
