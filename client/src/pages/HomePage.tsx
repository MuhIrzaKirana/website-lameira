import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Compass, Mountain as MountainIcon, Play, ShieldCheck, Zap } from 'lucide-react'
import { DateWindowBar } from '../components/DateWindowBar'
import { FaqAccordion } from '../components/FaqAccordion'
import { GearDetailModal } from '../components/GearDetailModal'
import { ProductCard } from '../components/ProductCard'
import { ScrollReveal } from '../components/ScrollReveal'
import { WeatherScannerPanel } from '../components/WeatherScannerPanel'
import { contentApi } from '../content/contentApi'
import { videoGuides } from '../content/fieldContent'
import { storeConfig } from '../config/storeConfig'
import { gearApi } from '../gear/gearApi'
import { useI18n } from '../i18n/i18n'
import { applyGearImageFallback } from '../lib/format'
import { useCart } from '../rental/cartStore'
import type { Category, Faq, GearSummary, Mountain, StoreSettings } from '../interface'

export function HomePage({ categories, mountains, settings }: HomePageProps) {
  const { locale, t } = useI18n()
  const { pickupAt, returnAt, openCart, syncStockFromCatalog } = useCart()
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [gear, setGear] = useState<GearSummary[]>([])
  const [loadingGear, setLoadingGear] = useState(true)
  const [inspected, setInspected] = useState<GearSummary | null>(null)
  const [faqs, setFaqs] = useState<Faq[]>([])

  useEffect(() => {
    contentApi
      .faqs()
      .then(setFaqs)
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    setLoadingGear(true)
    gearApi
      .list({
        pickupAt,
        returnAt,
        category: selectedCategory || undefined,
        featured: selectedCategory ? undefined : true,
      })
      .then((rows) => {
        setGear(rows.slice(0, 8))
        syncStockFromCatalog(rows)
      })
      .catch(() => undefined)
      .finally(() => setLoadingGear(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupAt, returnAt, selectedCategory])

  return (
    <div className="space-y-14">
      {/* 1. Hero Section */}
      <section id="hero" className="bg-surface border-b border-border-line overflow-hidden">
        <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block px-2.5 py-1 rounded bg-pine-soft border border-pine/20 font-mono text-xs font-bold text-pine">
              {storeConfig.storeName.toUpperCase()} • {settings.cityLabel}
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-ink tracking-tight leading-[1.05] max-w-3xl">
              {t.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl">
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={openCart}
                className="hero-cta-pulse px-5 py-3 rounded-md bg-amber-cta hover:bg-amber-hover text-white text-sm font-bold inline-flex items-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
              >
                <span>{t.ctaRentNow}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#katalog"
                className="px-5 py-3 rounded-md border border-pine bg-surface hover:bg-pine-soft text-pine text-sm font-bold transition-colors duration-200"
              >
                {t.ctaViewCatalog}
              </a>
              <Link
                to="/rencana"
                className="px-4 py-3 rounded-md border border-border-line bg-stone-bg hover:border-pine text-ink text-sm font-semibold inline-flex items-center gap-1.5 transition-colors duration-200"
              >
                <Compass className="w-4 h-4 text-rent-fg" />
                <span>{t.navPlanner}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="hero-media-motion relative aspect-[4/3] overflow-hidden rounded-xl border border-border-line bg-stone-bg shadow-xl shadow-ink/10">
              <img
                src="/hero-mountain.jpg"
                alt="Camping di pegunungan saat matahari terbit"
                onError={applyGearImageFallback}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/10" />
              <div className="hero-badge-motion absolute top-4 right-4 px-2.5 py-1 rounded-full bg-white/90 border border-white text-pine text-[11px] font-mono font-bold inline-flex items-center gap-1.5 shadow-sm">
                <MountainIcon className="w-3.5 h-3.5 text-amber-300" />
                OUTDOOR READY
              </div>
              <div className="hero-caption-motion absolute inset-x-5 bottom-5 p-4 rounded-lg bg-white/90 border border-white/80 shadow-lg backdrop-blur-sm">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink">Siap Menaklukkan Jalur?</h2>
                <p className="text-xs sm:text-sm text-ink-muted mt-1">Perlengkapan tepat, langkah lebih mantap.</p>
              </div>
            </div>
            <div className="hero-detail-card hero-detail-card-1 p-4 rounded-md border border-border-line bg-stone-bg flex items-start gap-3 transition-colors duration-200 hover:border-emerald-500/50">
              <ShieldCheck className="w-5 h-5 text-pine shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-sm text-ink">{t.perkQuality}</h2>
                <p className="text-xs text-ink-muted mt-0.5">{t.perkQualityDesc}</p>
              </div>
            </div>
            <div className="hero-detail-card hero-detail-card-2 p-4 rounded-md border border-border-line bg-stone-bg flex items-start gap-3 transition-colors duration-200 hover:border-emerald-500/50">
              <CheckCircle2 className="w-5 h-5 text-rent-fg shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-sm text-ink">{t.perkAffordable}</h2>
                <p className="text-xs text-ink-muted mt-0.5">{t.perkAffordableDesc}</p>
              </div>
            </div>
            <div className="hero-detail-card hero-detail-card-3 p-4 rounded-md border border-border-line bg-stone-bg flex items-start gap-3 transition-colors duration-200 hover:border-emerald-500/50">
              <Zap className="w-5 h-5 text-amber-cta shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-sm text-ink">{t.perkFast}</h2>
                <p className="text-xs text-ink-muted mt-0.5">{t.perkFastDesc}</p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 2. Featured Catalog & 8 Category Filter */}
      <section id="katalog" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <ScrollReveal className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-ink">{t.featuredHeading}</h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t.featuredSub}</p>
            </div>
            <Link
              to="/katalog"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-pine hover:underline shrink-0"
            >
              <span>{t.seeFullCatalog}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <DateWindowBar />

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border shrink-0 transition-colors duration-200 ${
                selectedCategory === ''
                  ? 'bg-pine text-white border-pine'
                  : 'bg-surface text-ink border-border-line hover:border-pine'
              }`}
            >
              {locale === 'id' ? 'Unggulan' : 'Featured'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border shrink-0 transition-colors duration-200 ${
                  selectedCategory === cat.slug
                    ? 'bg-pine text-white border-pine'
                    : 'bg-surface text-ink border-border-line hover:border-pine'
                }`}
              >
                {locale === 'id' ? cat.nameId : cat.nameEn}
              </button>
            ))}
          </div>
        </ScrollReveal>

        {loadingGear ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 rounded-md border border-border-line bg-surface animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {gear.map((item, index) => (
              <ProductCard key={item.id} item={item} index={index} onInspect={setInspected} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Expedition Weather Forecast Panel */}
      <section id="cuaca" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <WeatherScannerPanel mountains={mountains} />
        </ScrollReveal>
      </section>

      {/* 4. Video Documentation & FAQ Support Center */}
      <section id="blog" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <ScrollReveal className="lg:col-span-6 space-y-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-ink">{t.videoHeading}</h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t.videoSub}</p>
            </div>
            <Link to="/blog" className="text-xs font-bold text-pine hover:underline shrink-0">
              {locale === 'id' ? 'Semua Panduan →' : 'All Guides →'}
            </Link>
          </div>

          <div className="space-y-3">
            {videoGuides.map((vid) => (
              <div
                key={vid.id}
                className="bg-surface border border-border-line rounded-md overflow-hidden transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-emerald-500/50"
              >
                <div className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-pine-soft text-pine text-[11px] font-bold">
                        {locale === 'id' ? vid.tagId : vid.tagEn}
                      </span>
                      <span className="font-mono text-xs text-ink-muted">{vid.durationLabel}</span>
                    </div>
                    <h3 className="font-bold text-sm text-ink">
                      {locale === 'id' ? vid.titleId : vid.titleEn}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {locale === 'id' ? vid.descId : vid.descEn}
                    </p>
                  </div>
                  <a
                    href={vid.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-md bg-pine hover:bg-pine-dark text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-transform duration-200 hover:scale-105 active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 text-amber-cta" />
                    <span>{locale === 'id' ? 'Buka di YouTube' : 'Open on YouTube'}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>

        <ScrollReveal id="faq" delayMs={100} className="scroll-mt-20 lg:col-span-6 space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-ink">{t.faqHeading}</h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{t.faqSub}</p>
          </div>
          {faqs.length > 0 && <FaqAccordion faqs={faqs} />}
        </ScrollReveal>
      </section>

      <GearDetailModal summary={inspected} onClose={() => setInspected(null)} />
    </div>
  )
}

interface HomePageProps {
  categories: Category[]
  mountains: Mountain[]
  settings: StoreSettings
}
