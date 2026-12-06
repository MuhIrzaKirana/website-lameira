import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { LogOut, MessageCircle, ShieldCheck } from 'lucide-react'
import { useAuth } from '../auth/authStore'
import { storeConfig } from '../config/storeConfig'
import { useI18n } from '../i18n/i18n'
import { buildWhatsappDirectUrl, formatDateTimeWib, formatRupiah } from '../lib/format'
import { rentalApi } from '../rental/rentalApi'
import type { Rental, RentalStatus } from '../interface'

export function AccountPage() {
  const { locale } = useI18n()
  const { user, loading, isAdmin, logout } = useAuth()
  const [rentals, setRentals] = useState<Rental[]>([])
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    if (!user) return
    rentalApi
      .myRentals()
      .then(setRentals)
      .catch(() => setRentals([]))
      .finally(() => setFetching(false))
  }, [user])

  if (!loading && !user) return <Navigate to="/masuk" replace />

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {user && (
        <div className="bg-surface border border-border-line rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-pine-soft text-pine uppercase">
              {user.role}
            </span>
            <h1 className="text-xl font-extrabold text-ink">{user.fullName}</h1>
            <p className="font-mono text-xs text-ink-muted">
              WA: {user.whatsappNumber} {user.email ? `• ${user.email}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                className="px-3.5 py-2 rounded-md bg-pine text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4 text-amber-cta" />
                <span>Buka Dasbor Admin</span>
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              className="px-3.5 py-2 rounded-md border border-border-line bg-stone-bg hover:border-red-400 text-xs font-bold text-ink inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{locale === 'id' ? 'Keluar' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-ink">
          {locale === 'id' ? 'Riwayat Booking & Penyewaan Saya' : 'My Bookings & Rental History'}
        </h2>

        {fetching ? (
          <div className="h-32 rounded-md border border-border-line bg-surface animate-pulse" />
        ) : rentals.length === 0 ? (
          <div className="bg-surface border border-border-line rounded-md p-8 text-center space-y-2">
            <p className="text-sm text-ink-muted">
              {locale === 'id' ? 'Belum ada riwayat transaksi pada akun ini.' : 'No rental orders recorded yet.'}
            </p>
            <Link
              to="/katalog"
              className="inline-block px-4 py-2 rounded-md bg-amber-cta text-white text-xs font-bold"
            >
              {locale === 'id' ? 'Mulai Pilih Alat' : 'Browse Gear'}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {rentals.map((r) => (
              <div key={r.id} className="bg-surface border border-border-line rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border-line">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-ink">{r.bookingCode}</span>
                    <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${statusStyle(r.status)}`}>
                      {r.status.toUpperCase()}
                    </span>
                  </div>
                  <a
                    href={buildWhatsappDirectUrl(
                      `Halo Admin ${storeConfig.storeName}, konfirmasi pesanan *${r.bookingCode}* atas nama ${r.customerName}.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-pine hover:underline inline-flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Konfirmasi WA
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono text-ink-muted">
                  <p>Ambil: {formatDateTimeWib(r.pickupAt, locale)}</p>
                  <p>Kembali: {formatDateTimeWib(r.returnAt, locale)}</p>
                  <p className="font-bold text-ink sm:text-right">
                    Total ({r.durationDays}h): {formatRupiah(r.totalAmount)}
                    {r.penaltyFee > 0 ? ` (+Denda/Kondisi ${formatRupiah(r.penaltyFee)})` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {r.items.map((it) => (
                    <span
                      key={it.id}
                      className="px-2 py-1 rounded bg-stone-bg border border-border-line text-xs text-ink"
                    >
                      {it.productName} <strong className="font-mono">×{it.quantity}</strong>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function statusStyle(status: RentalStatus) {
  switch (status) {
    case 'booked':
      return 'bg-buy-bg text-buy-fg border border-blue-200'
    case 'active':
      return 'bg-rent-bg text-rent-fg border border-green-200'
    case 'returned':
      return 'bg-stone-bg text-ink border border-border-line'
    case 'cancelled':
      return 'bg-red-50 text-red-700 border border-red-200'
    default:
      return 'bg-amber-50 text-amber-800 border border-amber-200'
  }
}
