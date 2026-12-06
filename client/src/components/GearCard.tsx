import { Eye, Plus } from 'lucide-react'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { useI18n } from '../i18n/i18n'
import { applyGearImageFallback, formatRupiah, resolveGearImageUrl } from '../lib/format'
import { useCart } from '../rental/cartStore'
import type { GearSummary } from '../interface'

export function GearCard({ item, onInspect, index = 0 }: GearCardProps) {
  const { locale, t } = useI18n()
  const { addItem } = useCart()
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>()
  const isRent = item.transactionType === 'sewa'
  const outOfStock = item.availableStock <= 0

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${(index % 4) * 75}ms` }}
      className={`reveal-block h-full transition-all duration-500 ease-out ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      }`}
    >
      <article className="group h-full bg-surface border border-border-line rounded-md overflow-hidden flex flex-col justify-between transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-[0_12px_28px_-8px_rgba(34,197,94,0.22)]">
        <div>
          <button
            type="button"
            onClick={() => onInspect(item)}
            className="relative aspect-[4/3] bg-stone-bg border-b border-border-line overflow-hidden w-full text-left"
            aria-label={`Lihat detail ${item.name}`}
          >
            <img
              src={resolveGearImageUrl(item.primaryImageUrl)}
              alt={item.name}
              loading="lazy"
              onError={applyGearImageFallback}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />

            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded text-xs font-bold tracking-wide transition-transform duration-200 group-hover:scale-105 ${
                  isRent ? 'bg-rent-bg text-rent-fg' : 'bg-buy-bg text-buy-fg'
                }`}
              >
                {isRent ? t.badgeRent : t.badgeBuy}
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-pine text-white transition-colors duration-200 group-hover:bg-emerald-700">
                {locale === 'id' ? item.categoryNameId : item.categoryNameEn}
              </span>
            </div>

            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-ink/80 text-white font-mono text-[11px]">
              {item.sku}
            </span>
          </button>

          <div className="p-3.5 space-y-1.5">
            <h3
              className="font-bold text-ink text-sm sm:text-base leading-snug line-clamp-1 transition-colors duration-200 group-hover:text-emerald-400"
              title={item.name}
            >
              {item.name}
            </h3>
            <p className="text-xs text-ink-muted line-clamp-1" title={item.shortSpec}>
              {item.shortSpec}
            </p>
          </div>
        </div>

        <div className="px-3.5 pb-3.5 pt-1 space-y-3">
          <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-border-line">
            <div>
              <span className="font-mono font-bold text-ink text-sm sm:text-base">{formatRupiah(item.price)}</span>
              <span className="font-mono text-xs text-ink-muted">{isRent ? t.perDay : t.perUnit}</span>
            </div>
            <span
              className={`font-mono text-xs font-semibold px-2 py-0.5 rounded ${
                outOfStock
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : item.availableStock <= 3
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-stone-bg text-ink border border-border-line'
              }`}
            >
              {outOfStock ? t.outOfStock : `${t.stockLabel}: ${item.availableStock}`}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            <button
              type="button"
              onClick={() => onInspect(item)}
              className="col-span-2 px-2.5 py-2 rounded-md border border-border-line bg-stone-bg hover:border-emerald-500/60 text-ink text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors duration-200"
            >
              <Eye className="w-3.5 h-3.5" />
              {t.detailBtn}
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addItem(item, 1)}
              className="col-span-3 px-3 py-2 rounded-md bg-amber-cta text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-all duration-200 hover:scale-110 hover:bg-emerald-400 hover:text-ink active:scale-95 disabled:bg-border-line disabled:text-ink-muted disabled:hover:scale-100 disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.addToCart}
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}

export const ProductCard = GearCard

export interface GearCardProps {
  item: GearSummary
  onInspect: (item: GearSummary) => void
  index?: number
}
