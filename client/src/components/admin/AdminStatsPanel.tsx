import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Coins,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import type { AdminRentalStats } from '../../interface'
import { formatRupiah } from '../../lib/format'
import { rentalApi } from '../../rental/rentalApi'

export function AdminStatsPanel() {
  const [stats, setStats] = useState<AdminRentalStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setStats(await rentalApi.adminStats())
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Statistik belum dapat dimuat')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStats()
  }, [loadStats])

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-amber-cta font-bold">Ringkasan Bisnis</p>
          <h2 className="text-lg sm:text-xl font-extrabold text-ink">Statistik Operasional</h2>
          <p className="text-xs text-ink-muted">Pantau pemasukan, booking, alat keluar, denda keterlambatan, dan biaya kondisi alat.</p>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && <span className="text-[11px] text-ink-muted">Diperbarui {formatTime(lastUpdated)}</span>}
          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            className="px-2.5 py-1.5 rounded-md border border-border-line bg-surface hover:border-pine disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => void loadStats()} className="font-bold underline shrink-0">
            Coba lagi
          </button>
        </div>
      )}

      {!stats && loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 rounded-md bg-surface border border-border-line animate-pulse" />
          ))}
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard
              label={`Pendapatan ${stats.monthLabel}`}
              value={formatRupiah(stats.monthRevenue)}
              detail={`${formatNumber(stats.monthBookingCount)} booking bulan ini`}
              icon={<Coins className="w-4 h-4" />}
              tone="pine"
            />
            <StatCard
              label={`Pendapatan ${stats.yearLabel}`}
              value={formatRupiah(stats.yearRevenue)}
              detail={`${formatNumber(stats.yearBookingCount)} booking tahun ini`}
              icon={<TrendingUp className="w-4 h-4" />}
              tone="amber"
            />
            <StatCard
              label="Total Booking"
              value={formatNumber(stats.totalBookings)}
              detail={`${formatNumber(stats.activeBookings)} sedang berjalan`}
              icon={<ShoppingBag className="w-4 h-4" />}
              tone="blue"
            />
            <StatCard
              label={`Total Denda & Kondisi ${stats.yearLabel}`}
              value={formatRupiah(stats.yearPenalty)}
              detail={`${formatRupiah(stats.monthPenalty)} terkumpul bulan ini`}
              icon={<AlertTriangle className="w-4 h-4" />}
              tone="red"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
            <MiniStat label="Menunggu" value={stats.pendingBookings} icon={<Clock3 className="w-3.5 h-3.5" />} />
            <MiniStat label="Disewa" value={stats.activeBookings} icon={<Activity className="w-3.5 h-3.5" />} />
            <MiniStat label="Selesai" value={stats.completedBookings} icon={<CheckCircle2 className="w-3.5 h-3.5" />} />
            <MiniStat label="Dibatalkan" value={stats.cancelledBookings} icon={<XCircle className="w-3.5 h-3.5" />} />
            <MiniStat label="Unit Keluar" value={stats.totalUnits} icon={<PackageCheck className="w-3.5 h-3.5" />} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-surface border border-border-line rounded-md p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-pine-soft text-pine flex items-center justify-center shrink-0">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider font-bold text-ink-muted">Alat paling sering dipesan</p>
                <p className="text-sm font-extrabold text-ink truncate">
                  {stats.topProduct ? stats.topProduct.name : 'Belum ada data booking'}
                </p>
                {stats.topProduct && (
                  <p className="text-xs text-ink-muted font-mono">{formatNumber(stats.topProduct.quantity)} unit tercatat</p>
                )}
              </div>
            </div>

            <div className="bg-surface border border-border-line rounded-md p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-buy-bg text-buy-fg flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-bold text-ink-muted">Cara baca angka</p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Pendapatan menghitung booking yang tidak dibatalkan. Denda keterlambatan dan biaya kerusakan dipisahkan dari pendapatan sewa agar mudah dipantau.
                </p>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}

function StatCard({ label, value, detail, icon, tone }: StatCardProps) {
  const toneClass = {
    pine: 'bg-pine-soft text-pine',
    amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-buy-bg text-buy-fg',
    red: 'bg-red-50 text-red-700',
  }[tone]

  return (
    <div className="bg-surface border border-border-line rounded-md p-4 min-h-32 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] uppercase tracking-wider font-bold text-ink-muted">{label}</p>
        <span className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${toneClass}`}>{icon}</span>
      </div>
      <div>
        <p className="font-mono text-xl sm:text-2xl font-extrabold text-ink leading-tight">{value}</p>
        <p className="text-[11px] text-ink-muted mt-1">{detail}</p>
      </div>
    </div>
  )
}

function MiniStat({ label, value, icon }: MiniStatProps) {
  return (
    <div className="bg-surface border border-border-line rounded-md p-3 flex items-center gap-2 min-w-0">
      <span className="text-pine shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] text-ink-muted truncate">{label}</p>
        <p className="font-mono font-extrabold text-sm text-ink">{formatNumber(value)}</p>
      </div>
    </div>
  )
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('id-ID').format(value)
}

function formatTime(value: Date) {
  return value.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

interface StatCardProps {
  label: string
  value: string
  detail: string
  icon: ReactNode
  tone: 'pine' | 'amber' | 'blue' | 'red'
}

interface MiniStatProps {
  label: string
  value: number
  icon: ReactNode
}
