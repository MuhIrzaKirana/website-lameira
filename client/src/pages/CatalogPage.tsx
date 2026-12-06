import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { DateWindowBar } from '../components/DateWindowBar'
import { GearDetailModal } from '../components/GearDetailModal'
import { ProductCard } from '../components/ProductCard'
import { ScrollReveal } from '../components/ScrollReveal'
import { gearApi } from '../gear/gearApi'
import { useI18n } from '../i18n/i18n'
import { useCart } from '../rental/cartStore'
import type { Category, GearSummary, TransactionType } from '../interface'

export function CatalogPage({ categories }: { categories: Category[] }) {
  const { locale, t } = useI18n()
  const { pickupAt, returnAt, syncStockFromCatalog } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeCategory = searchParams.get('category') ?? ''
  const activeType = (searchParams.get('type') as TransactionType | null) ?? ''
  const [searchText, setSearchText] = useState(searchParams.get('q') ?? '')
  const [items, setItems] = useState<GearSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [inspected, setInspected] = useState<GearSummary | null>(null)

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      gearApi
        .list({
          pickupAt,
          returnAt,
          category: activeCategory || undefined,
          type: activeType || undefined,
          search: searchText.trim() || undefined,
        })
        .then((rows) => {
          setItems(rows)
          syncStockFromCatalog(rows)
        })
        .catch(() => setItems([]))
        .finally(() => setLoading(false))
    }, 150)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupAt, returnAt, activeCategory, activeType, searchText])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <ScrollReveal className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">
              {locale === 'id' ? 'Katalog Sewa & Beli Perlengkapan' : 'Hybrid Rent & Buy Gear Catalog'}
            </h1>
            <p className="text-sm text-ink-muted mt-0.5">
              {locale === 'id'
                ? 'Sisa stok dihitung otomatis sesuai tanggal ambil, tanggal kembali, dan jeda cuci peralatan.'
                : 'Available physical units update dynamically for your chosen pickup & return dates.'}
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-pine bg-pine-soft border border-pine/20 px-2.5 py-1 rounded self-start sm:self-auto">
            {items.length} {locale === 'id' ? 'item ditampilkan' : 'items'}
          </span>
        </div>

        <DateWindowBar />
      </ScrollReveal>

      <ScrollReveal delayMs={60} className="bg-surface border border-border-line rounded-md p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value)
                updateFilter('q', e.target.value)
              }}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 rounded-md border border-border-line bg-stone-bg text-sm focus:outline-none focus:border-pine"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => {
                  setSearchText('')
                  updateFilter('q', '')
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-ink-muted mr-1 hidden sm:block" />
            {(
              [
                { value: '', label: t.allTypes },
                { value: 'sewa', label: t.badgeRent },
                { value: 'beli', label: t.badgeBuy },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateFilter('type', opt.value)}
                className={`px-3 py-2 rounded-md text-xs font-bold border transition-colors duration-200 ${
                  activeType === opt.value
                    ? 'bg-pine text-white border-pine'
                    : 'bg-stone-bg text-ink border-border-line hover:border-pine'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateFilter('category', '')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border shrink-0 transition-colors duration-200 ${
              activeCategory === ''
                ? 'bg-pine text-white border-pine'
                : 'bg-stone-bg text-ink border-border-line hover:border-pine'
            }`}
          >
            {t.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border shrink-0 transition-colors duration-200 ${
                activeCategory === cat.slug
                  ? 'bg-pine text-white border-pine'
                  : 'bg-stone-bg text-ink border-border-line hover:border-pine'
              }`}
            >
              {locale === 'id' ? cat.nameId : cat.nameEn}
              {typeof cat.productCount === 'number' && (
                <span className="ml-1.5 font-mono text-[11px] opacity-75">({cat.productCount})</span>
              )}
            </button>
          ))}
        </div>
      </ScrollReveal>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 rounded-md border border-border-line bg-surface animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <ScrollReveal className="bg-surface border border-border-line rounded-md p-10 text-center space-y-2">
          <p className="font-bold text-ink">
            {locale === 'id' ? 'Tidak ada peralatan yang cocok dengan filter.' : 'No gear matched your filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchText('')
              setSearchParams({}, { replace: true })
            }}
            className="px-4 py-2 rounded-md bg-pine text-white text-xs font-bold"
          >
            {locale === 'id' ? 'Reset Filter' : 'Reset Filters'}
          </button>
        </ScrollReveal>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item, index) => (
            <ProductCard key={item.id} item={item} index={index} onInspect={setInspected} />
          ))}
        </div>
      )}

      <GearDetailModal summary={inspected} onClose={() => setInspected(null)} />
    </div>
  )
}
