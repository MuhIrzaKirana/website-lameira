import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/authStore'
import { CartDrawer } from './components/CartDrawer'
import { FloatingWhatsapp } from './components/FloatingWhatsapp'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import { FALLBACK_STORE_SETTINGS, settingsApi } from './config/settingsApi'
import { gearApi } from './gear/gearApi'
import { I18nProvider } from './i18n/i18n'
import { BlogPage } from './pages/BlogPage'
import { CatalogPage } from './pages/CatalogPage'
import { HomePage } from './pages/HomePage'
import { TripPlannerPage } from './pages/TripPlannerPage'
import { TripsPage } from './pages/TripsPage'
import { WeatherPage } from './pages/WeatherPage'
import { CartProvider } from './rental/cartStore'
import { weatherApi } from './weather/weatherApi'
import type { Category, Mountain, StoreSettings } from './interface'

const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth'
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior })
        return
      }
    }
    window.scrollTo({ top: 0, behavior })
  }, [pathname, hash])
  return null
}

function AppShell() {
  const [categories, setCategories] = useState<Category[]>([])
  const [mountains, setMountains] = useState<Mountain[]>([])
  const [settings, setSettings] = useState<StoreSettings>(FALLBACK_STORE_SETTINGS)

  const refreshCategories = useCallback(() => {
    gearApi
      .categories()
      .then(setCategories)
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    refreshCategories()
    weatherApi
      .mountains()
      .then(setMountains)
      .catch(() => undefined)
    settingsApi
      .get()
      .then(setSettings)
      .catch(() => undefined)
  }, [refreshCategories])

  return (
    <div className="min-h-screen flex flex-col bg-stone-bg text-ink">
      <ScrollToTop />
      <Navbar settings={settings} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage categories={categories} mountains={mountains} settings={settings} />} />
          <Route path="/katalog" element={<CatalogPage categories={categories} />} />
          <Route path="/cuaca" element={<WeatherPage mountains={mountains} />} />
          <Route path="/rencana" element={<TripPlannerPage mountains={mountains} categories={categories} />} />
          <Route path="/trip" element={<TripsPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/masuk" element={<Navigate to="/admin" replace />} />
          <Route path="/akun" element={<Navigate to="/" replace />} />
          <Route
            path="/admin"
            element={
              <Suspense
                fallback={
                  <div className="max-w-7xl mx-auto px-4 py-12">
                    <div className="h-40 rounded-md border border-border-line bg-surface animate-pulse" />
                  </div>
                }
              >
                <AdminPage
                  categories={categories}
                  settings={settings}
                  onCatalogMutated={refreshCategories}
                  onSettingsSaved={setSettings}
                />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer categories={categories} settings={settings} />
      <FloatingWhatsapp />
      <CartDrawer />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <CartProvider>
            <AppShell />
          </CartProvider>
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  )
}
