import { useEffect, useState, type FormEvent } from 'react'
import { BarChart3, ClipboardList, KeyRound, Lock, MapPin, PackageSearch, ShieldCheck } from 'lucide-react'
import { authApi } from '../auth/authApi'
import { AdminGearTab } from '../components/admin/AdminGearTab'
import { AdminRentalsTab } from '../components/admin/AdminRentalsTab'
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab'
import { AdminStatsPanel } from '../components/admin/AdminStatsPanel'
import { storeConfig } from '../config/storeConfig'
import { httpClient } from '../lib/httpClient'
import type { Category, PublicUser, StoreSettings } from '../interface'

export function AdminPage({ categories, settings, onCatalogMutated, onSettingsSaved }: AdminPageProps) {
  const [adminUser, setAdminUser] = useState<PublicUser | null>(() => httpClient.getAdminUser())

  const [tab, setTab] = useState<'gear' | 'rentals' | 'settings' | 'stats'>('gear')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!adminUser) return
    const activityEvents = ['click', 'keydown', 'scroll', 'touchstart'] as const
    const handleActivity = () => httpClient.touchAdminSession()
    const expiryTimer = window.setInterval(() => {
      if (httpClient.hasTransientAdminToken()) return
      setAdminUser(null)
      setError('Sesi admin berakhir setelah 30 menit tidak aktif. Silakan login kembali.')
    }, 30_000)

    activityEvents.forEach((eventName) => window.addEventListener(eventName, handleActivity))
    return () => {
      window.clearInterval(expiryTimer)
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, handleActivity))
    }
  }, [adminUser])

  const handleGateLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await authApi.login({ identifier: identifier.trim(), password })
      if (res.user.role !== 'admin') {
        httpClient.clearAdminSession()
        setError('Akses ditolak: akun ini bukan akun staf Admin Basecamp.')
        return
      }
      httpClient.setAdminSession(res.token, res.user)
      setAdminUser(res.user)
      setPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login admin gagal')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLockSession = () => {
    httpClient.clearAdminSession()
    setAdminUser(null)
    setPassword('')
  }

  if (!adminUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 space-y-4">
        <div className="bg-surface border border-border-line rounded-lg overflow-hidden">
          <div className="px-5 py-4 bg-pine text-white flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-amber-cta shrink-0" />
            <div>
              <h1 className="font-extrabold text-base">Verifikasi Wajib Admin Basecamp</h1>
              <p className="text-[11px] text-white/80">
                Sesi bertahan saat reload dan berakhir setelah 30 menit tidak aktif atau tab ditutup.
              </p>
            </div>
          </div>

          <form onSubmit={handleGateLogin} className="p-5 sm:p-6 space-y-4">
            {error && (
              <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">
                Email atau Nomor WhatsApp Admin *
              </span>
              <input
                type="text"
                required
                autoFocus
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Masukkan email atau nomor WhatsApp"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Kata Sandi Admin *</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-md bg-amber-cta hover:bg-amber-hover disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>{submitting ? 'Memverifikasi...' : 'Buka Dashboard Admin'}</span>
            </button>
          </form>
        </div>

      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-surface border border-border-line rounded-md p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-pine bg-pine-soft border border-pine/20 px-2.5 py-0.5 rounded">
              <ShieldCheck className="w-3.5 h-3.5" />
              SESI AKTIF: {adminUser.fullName.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={handleLockSession}
              className="px-2.5 py-0.5 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1"
            >
              <Lock className="w-3 h-3" />
              <span>Kunci & Keluar Admin</span>
            </button>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-ink">
            Panel Admin Basecamp {storeConfig.storeName}
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted">
            Kelola inventaris & foto 4:3 WebP, checklist kerusakan alat, serta lokasi & jam operasional basecamp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('gear')}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-bold border inline-flex items-center gap-1.5 ${
              tab === 'gear'
                ? 'bg-pine text-white border-pine'
                : 'bg-stone-bg text-ink border-border-line hover:border-pine'
            }`}
          >
            <PackageSearch className="w-4 h-4 text-amber-cta" />
            <span>Master Alat & Foto</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('rentals')}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-bold border inline-flex items-center gap-1.5 ${
              tab === 'rentals'
                ? 'bg-pine text-white border-pine'
                : 'bg-stone-bg text-ink border-border-line hover:border-pine'
            }`}
          >
            <ClipboardList className="w-4 h-4 text-amber-cta" />
            <span>Pesanan & Kondisi Alat</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-bold border inline-flex items-center gap-1.5 ${
              tab === 'settings'
                ? 'bg-pine text-white border-pine'
                : 'bg-stone-bg text-ink border-border-line hover:border-pine'
            }`}
          >
            <MapPin className="w-4 h-4 text-amber-cta" />
            <span>Lokasi Basecamp</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('stats')}
            className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-bold border inline-flex items-center gap-1.5 ${
              tab === 'stats'
                ? 'bg-pine text-white border-pine'
                : 'bg-stone-bg text-ink border-border-line hover:border-pine'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-amber-cta" />
            <span>Statistik</span>
          </button>
        </div>
      </div>

      {tab === 'gear' && <AdminGearTab categories={categories} onCatalogMutated={onCatalogMutated} />}
      {tab === 'rentals' && <AdminRentalsTab />}
      {tab === 'settings' && <AdminSettingsTab settings={settings} onSettingsSaved={onSettingsSaved} />}
      {tab === 'stats' && <AdminStatsPanel />}
    </div>
  )
}

interface AdminPageProps {
  categories: Category[]
  settings: StoreSettings
  onCatalogMutated: () => void
  onSettingsSaved: (next: StoreSettings) => void
}
