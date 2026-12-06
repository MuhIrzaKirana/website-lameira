import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, UserPlus } from 'lucide-react'
import { useAuth } from '../auth/authStore'
import { storeConfig } from '../config/storeConfig'
import { useI18n } from '../i18n/i18n'

export function AuthPage() {
  const { locale } = useI18n()
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [identifier, setIdentifier] = useState('')
  const [fullName, setFullName] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const user =
        mode === 'login'
          ? await login({ identifier, password })
          : await register({
              fullName,
              whatsappNumber,
              email: email.trim() || null,
              password,
            })
      if (user.role === 'admin') {
        navigate('/admin', { state: { freshAdminUser: user } })
      } else {
        navigate('/akun')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-5">
      <div className="bg-surface border border-border-line rounded-lg overflow-hidden">
        <div className="grid grid-cols-2 border-b border-border-line bg-stone-bg">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError(null)
            }}
            className={`py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 ${
              mode === 'login' ? 'bg-surface text-pine border-b-2 border-pine' : 'text-ink-muted'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>{locale === 'id' ? 'Masuk Akun' : 'Sign In'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError(null)
            }}
            className={`py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 ${
              mode === 'register' ? 'bg-surface text-pine border-b-2 border-pine' : 'text-ink-muted'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>{locale === 'id' ? 'Daftar Penyewa' : 'Create Account'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div>
            <h1 className="text-lg font-extrabold text-ink">
              {mode === 'login'
                ? locale === 'id'
                  ? 'Masuk dengan WhatsApp atau Email'
                  : 'Sign In with WhatsApp or Email'
                : locale === 'id'
                  ? `Buat Akun Penyewa ${storeConfig.storeName}`
                  : 'Register Renter Account'}
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">
              {locale === 'id'
                ? 'Simpan profil nomor WA, pantau status booking, atau akses Dasbor Admin Basecamp.'
                : 'Save your WhatsApp profile, view rental history, or open the Basecamp Admin Dashboard.'}
            </p>
          </div>

          {error && (
            <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
          )}

          {mode === 'login' ? (
            <label className="block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">
                {locale === 'id' ? 'Email atau Nomor WhatsApp' : 'Email or WhatsApp Number'}
              </span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="0812xxxx / email@domain.com"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
              />
            </label>
          ) : (
            <>
              <label className="block">
                <span className="text-xs font-semibold text-ink-muted block mb-1">
                  {locale === 'id' ? 'Nama Lengkap' : 'Full Name'} *
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama sesuai KTP/SIM"
                  className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-ink-muted block mb-1">Nomor WhatsApp *</span>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="0812-3456-7890"
                  className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-sm focus:outline-none focus:border-pine"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-ink-muted block mb-1">
                  Email ({locale === 'id' ? 'opsional' : 'optional'})
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
                />
              </label>
            </>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-ink-muted block mb-1">
              {locale === 'id' ? 'Kata Sandi' : 'Password'} *
            </span>
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimal 8 karakter' : '••••••••'}
              className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-md bg-amber-cta hover:bg-amber-hover disabled:opacity-60 text-white text-sm font-bold"
          >
            {loading
              ? 'Memproses...'
              : mode === 'login'
                ? locale === 'id'
                  ? 'Masuk Sekarang'
                  : 'Sign In'
                : locale === 'id'
                  ? 'Daftar & Masuk'
                  : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
