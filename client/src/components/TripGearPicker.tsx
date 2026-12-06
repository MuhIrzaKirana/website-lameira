import { useMemo, useState } from 'react'
import { Check, Minus, Plus, Search, X } from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import { applyGearImageFallback, formatRupiah, resolveGearImageUrl } from '../lib/format'
import type { Category, GearSummary, PlannedGearLine } from '../interface'

export function TripGearPicker({
  catalog,
  categories,
  planLines,
  loading,
  onAddProduct,
  onChangeQty,
  onClose,
}: TripGearPickerProps) {
  const { locale, t } = useI18n()
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('')

  const planByProductId = useMemo(
    () => new Map(planLines.map((line) => [line.productId, line])),
    [planLines],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return catalog.filter((item) => {
      if (activeCategory && item.categorySlug !== activeCategory) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.shortSpec.toLowerCase().includes(q)
      )
    })
  }, [catalog, activeCategory, search])

  return (
    <div className="bg-surface border-2 border-pine/40 rounded-md overflow-hidden">
      <div className="px-4 py-3 bg-pine text-white flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm">
            {locale === 'id'
              ? 'Tambah Peralatan Lain dari Katalog'
              : 'Add Extra Equipment from Catalog'}
          </h3>
          <p className="text-[11px] text-white/80">
            {locale === 'id'
              ? 'Stok otomatis mengikuti tanggal Ambil & Kembali yang sedang dipilih.'
              : 'Live stock reflects your selected Pickup & Return dates.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-md border border-white/25 hover:bg-white/10"
          aria-label="Tutup Pemilih Alat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 bg-stone-bg border-b border-border-line space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              locale === 'id'
                ? 'Cari carrier, kompor, gas kaleng, kursi lipat, trekking pole, SKU...'
                : 'Search backpack, stove, butane gas, camp chair, trekking poles, SKU...'
            }
            className="w-full pl-9 pr-8 py-2 rounded-md border border-border-line bg-surface text-xs sm:text-sm focus:outline-none focus:border-pine"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              aria-label="Bersihkan pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold border shrink-0 transition-colors ${
              activeCategory === ''
                ? 'bg-pine text-white border-pine'
                : 'bg-surface text-ink border-border-line hover:border-pine'
            }`}
          >
            {locale === 'id' ? 'Semua' : 'All'}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border shrink-0 transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-pine text-white border-pine'
                  : 'bg-surface text-ink border-border-line hover:border-pine'
              }`}
            >
              {getCategoryLabel(cat, locale)}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-border-line bg-surface">
        {loading ? (
          <div className="p-6 text-center text-xs text-ink-muted">
            {locale === 'id' ? 'Memuat stok katalog...' : 'Loading catalog stock...'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-ink-muted">
            {locale === 'id'
              ? 'Tidak ada peralatan yang cocok dengan kata kunci atau kategori ini.'
              : 'No equipment matched your search or category.'}
          </div>
        ) : (
          filtered.map((item) => {
            const existing = planByProductId.get(item.id)
            const isRent = item.transactionType === 'sewa'
            const outOfStock = item.availableStock <= 0

            return (
              <div
                key={item.id}
                className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-bg/60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 aspect-[4/3] rounded border border-border-line bg-stone-bg overflow-hidden shrink-0">
                    <img
                      src={resolveGearImageUrl(item.primaryImageUrl)}
                      alt={item.name}
                      loading="lazy"
                      onError={applyGearImageFallback}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isRent ? 'bg-rent-bg text-rent-fg' : 'bg-buy-bg text-buy-fg'
                        }`}
                      >
                        {isRent ? t.badgeRent : t.badgeBuy}
                      </span>
                      <span className="font-bold text-xs sm:text-sm text-ink truncate">{item.name}</span>
                      <span className="font-mono text-[11px] text-ink-muted">({item.sku})</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
                      <span className="font-semibold text-ink">
                        {formatRupiah(item.price)}
                        <span className="text-ink-muted font-normal">{isRent ? t.perDay : t.perUnit}</span>
                      </span>
                      <span className="text-border-line">•</span>
                      <span
                        className={outOfStock ? 'text-red-700 font-semibold' : 'text-pine font-semibold'}
                        title={outOfStock ? t.outOfStock : undefined}
                      >
                        {t.stockLabel}: {item.availableStock}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  {existing ? (
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 rounded bg-pine-soft border border-pine/20 text-pine text-[11px] font-bold inline-flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        {locale === 'id' ? 'Sudah di Daftar' : 'In Plan'}
                      </span>
                      <div className="flex items-center border border-border-line rounded bg-stone-bg">
                        <button
                          type="button"
                          onClick={() => onChangeQty(item.id, -1)}
                          className="p-1.5 hover:bg-surface"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-bold">{existing.recommendedQty}</span>
                        <button
                          type="button"
                          disabled={existing.recommendedQty >= item.availableStock}
                          onClick={() => onChangeQty(item.id, 1)}
                          className="p-1.5 hover:bg-surface disabled:opacity-40"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onAddProduct(item)}
                      className="px-3 py-1.5 rounded-md bg-amber-cta hover:bg-amber-hover disabled:bg-border-line disabled:text-ink-muted disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{locale === 'id' ? 'Tambah' : 'Add'}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

function getCategoryLabel(category: Category, locale: 'id' | 'en') {
  if (locale === 'en') return category.nameEn

  const labels: Record<string, string> = {
    shelter: 'Shelter',
    bedding: 'Bedding',
    'cooking-set': 'Cooking Set',
    packs: 'Packs',
    furniture: 'Furniture',
    lighting: 'Lighting',
    'trekking-tools': 'Trekking Tools',
    consumable: 'Perlengkapan Dijual',
  }

  return labels[category.slug] ?? category.nameId
}

interface TripGearPickerProps {
  catalog: GearSummary[]
  categories: Category[]
  planLines: PlannedGearLine[]
  loading: boolean
  onAddProduct: (product: GearSummary) => void
  onChangeQty: (productId: string, delta: number) => void
  onClose: () => void
}
