import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Globe, Menu, Mountain, ShoppingCart, X } from 'lucide-react'
import { storeConfig } from '../config/storeConfig'
import { useI18n } from '../i18n/i18n'
import { useCart } from '../rental/cartStore'
import type { StoreSettings } from '../interface'

export function Navbar({ settings }: { settings: StoreSettings }) {
  const { locale, toggleLocale, t } = useI18n()
  const { totals, openCart } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [
    { to: '/katalog', label: t.navCatalog },
    { to: '/cuaca', label: t.navWeather },
    { to: '/rencana', label: t.navPlanner },
    { to: '/trip', label: t.navTrips },
    { to: '/blog', label: t.navBlog },
  ]

  return (
    <header className="sticky top-0 z-40 bg-pine text-white border-b border-pine-dark">
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        <Link to="/" className="flex items-center gap-2.5 min-w-0 flex-1" onClick={() => setMobileOpen(false)}>
          <span className="w-9 h-9 rounded-md bg-white/10 border border-white/20 flex items-center justify-center">
            <Mountain className="w-5 h-5 text-amber-cta" />
          </span>
          <div className="leading-tight min-w-0">
            <span className="font-extrabold tracking-tight text-sm sm:text-base block truncate">{storeConfig.storeName}</span>
            <span className="font-mono text-[11px] text-white/75 hidden sm:block truncate">{settings.cityLabel}</span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/15 text-white' : 'text-white/80 hover:text-white hover:bg-white/10'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLocale}
            title="Switch Language (ID / EN)"
            className="px-2 sm:px-2.5 py-1.5 rounded-md border border-white/25 hover:bg-white/10 text-xs font-mono font-semibold flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5 text-white/80" />
            <span className="hidden sm:inline">{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={openCart}
            className="relative px-2 sm:px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 flex items-center gap-1.5 sm:gap-2 text-sm font-medium"
          >
            <ShoppingCart className="w-4 h-4 text-amber-cta" />
            <span className="font-mono text-xs font-bold bg-amber-cta text-white px-1.5 py-0.5 rounded">
              {totals.totalUnits}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-1.5 sm:p-2 rounded-md border border-white/20 hover:bg-white/10"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/15 bg-pine-dark px-4 py-3 space-y-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-md text-sm font-medium ${
                  isActive ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  )
}
