import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { CheckCircle2, Clock, Minus, Plus, RotateCcw, ShieldAlert, ShieldCheck, ShoppingCart, Truck, X } from 'lucide-react'
import { gearApi } from '../gear/gearApi'
import { useI18n } from '../i18n/i18n'
import { applyGearImageFallback, formatRupiah, resolveGearImageUrl } from '../lib/format'
import { useCart } from '../rental/cartStore'
import type { GearDetail, GearSummary } from '../interface'

export function GearDetailModal({ summary, onClose }: GearDetailModalProps) {
  const { locale, t } = useI18n()
  const { pickupAt, returnAt, addItem } = useCart()
  const [detail, setDetail] = useState<GearDetail | null>(null)
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!summary) {
      setDetail(null)
      return
    }
    setActiveImgIdx(0)
    setQty(1)
    setLoading(true)
    gearApi
      .detail(summary.id, { pickupAt, returnAt })
      .then((res) => setDetail(res))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false))
  }, [summary, pickupAt, returnAt])

  useEffect(() => {
    if (!summary) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [summary])

  if (!summary) return null

  const data = detail ?? summary
  const isRent = data.transactionType === 'sewa'
  const images = detail?.images ?? []
  const currentImg = images[activeImgIdx]?.imageUrl ?? data.primaryImageUrl
  const includedList = (detail?.includedItems ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const stockReady = data.availableStock > 0
  const categoryName = locale === 'id' ? data.categoryNameId : data.categoryNameEn
  const description = loading ? summary.shortSpec : detail?.description || summary.shortSpec

  const handleAdd = () => {
    addItem(data, qty, true)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border-line rounded-2xl max-w-6xl w-full overflow-hidden my-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border-line flex items-center justify-between bg-surface">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-lg bg-pine-soft text-pine flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <p className="font-bold text-sm text-ink">{data.name}</p>
              <p className="font-mono text-[11px] text-ink-muted">{data.sku} • {categoryName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-border-line bg-stone-bg hover:border-pine hover:text-pine transition-colors"
            aria-label="Tutup detail produk"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 max-h-[calc(100vh-7rem)] overflow-y-auto">
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[4/3] rounded-2xl border border-border-line bg-stone-bg overflow-hidden">
              <img
                key={currentImg ?? 'fallback'}
                src={resolveGearImageUrl(currentImg)}
                alt={data.name}
                onError={applyGearImageFallback}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${isRent ? 'bg-rent-bg text-rent-fg' : 'bg-buy-bg text-buy-fg'}`}>
                  {isRent ? t.badgeRent : t.badgeBuy}
                </span>
                <span className="px-3 py-1 rounded-full bg-ink/80 text-white font-mono text-[11px]">
                  {data.sku}
                </span>
              </div>
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`aspect-[4/3] rounded-lg border overflow-hidden transition-all ${
                      idx === activeImgIdx ? 'border-pine ring-2 ring-pine/20' : 'border-border-line hover:border-pine/60'
                    }`}
                  >
                    <img
                      src={resolveGearImageUrl(img.imageUrl)}
                      alt={img.altText ?? data.name}
                      onError={applyGearImageFallback}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className={`rounded-xl border p-4 flex items-center gap-3 ${stockReady ? 'bg-rent-bg border-green-200 text-rent-fg' : 'bg-red-50 border-red-200 text-red-700'}`}>
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-widest">
                  {stockReady ? (locale === 'id' ? `Status: Ready Tersedia (${data.availableStock} Unit)` : `Status: Ready (${data.availableStock} Units)`) : t.outOfStock}
                </p>
                <p className="text-xs opacity-80 mt-0.5">
                  {stockReady
                    ? (locale === 'id' ? 'Stok dihitung sesuai tanggal ambil dan jadwal kembali.' : 'Stock is calculated for your selected rental dates.')
                    : (locale === 'id' ? 'Pilih perlengkapan lain dari katalog.' : 'Choose another item from the catalog.')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <FeatureCard icon={<Truck className="w-5 h-5" />} title={locale === 'id' ? 'Cepat' : 'Fast'} subtitle={locale === 'id' ? 'Pengambilan' : 'Pickup'} />
              <FeatureCard icon={<ShieldCheck className="w-5 h-5" />} title={locale === 'id' ? 'Terjamin' : 'Checked'} subtitle={locale === 'id' ? 'Kualitas' : 'Quality'} />
              <FeatureCard icon={<RotateCcw className="w-5 h-5" />} title={locale === 'id' ? 'Mudah' : 'Easy'} subtitle={locale === 'id' ? 'Pengembalian' : 'Return'} />
              <FeatureCard icon={<CheckCircle2 className="w-5 h-5" />} title="Ready" subtitle={locale === 'id' ? 'Tersedia' : 'Available'} />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-pine uppercase tracking-[0.18em]">{categoryName}</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-2 leading-tight">{data.name}</h2>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">{description}</p>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-border-line">
                <div>
                  <span className="font-mono font-extrabold text-3xl text-pine">{formatRupiah(data.price)}</span>
                  <span className="font-mono text-sm text-ink-muted ml-2">{isRent ? t.perDay : t.perUnit}</span>
                </div>
                <span className={`px-3 py-1.5 rounded-full font-mono text-xs font-bold ${stockReady ? 'bg-rent-bg text-rent-fg' : 'bg-red-50 text-red-700'}`}>
                  {t.stockLabel}: {data.availableStock}
                </span>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-ink uppercase tracking-wider mb-3">
                  {locale === 'id' ? 'Deskripsi Produk' : 'Product Description'}
                </h3>
                <div className="rounded-xl border border-border-line bg-stone-bg overflow-hidden">
                  <DetailRow label={locale === 'id' ? 'Fungsi' : 'Function'} value={description} />
                  <DetailRow
                    label={locale === 'id' ? 'Kelengkapan' : 'Included'}
                    value={includedList.length > 0 ? includedList.join(', ') : (locale === 'id' ? 'Sesuai foto dan detail produk' : 'As shown in the product details')}
                  />
                  <DetailRow
                    label={locale === 'id' ? 'Catatan' : 'Note'}
                    value={isRent ? (locale === 'id' ? 'Dikembalikan dalam kondisi lengkap dan bersih.' : 'Return complete and clean after use.') : (locale === 'id' ? 'Barang untuk dibeli.' : 'Item for purchase.')}
                  />
                </div>
              </div>

              {isRent && (
                <div className="space-y-2.5 rounded-xl border border-border-line p-3.5">
                  <p className="flex items-center gap-1.5 font-mono">
                    <Clock className="w-3.5 h-3.5 text-pine" />
                    <span>
                      {locale === 'id'
                        ? `Jeda cuci/jemur pasca sewa: ${data.cleaningBufferHours} jam`
                        : `Post-return cleaning buffer: ${data.cleaningBufferHours}h`}
                    </span>
                  </p>
                  {detail && detail.replacementCost > 0 && (
                    <p className="flex items-center gap-1.5 font-mono">
                    <ShieldAlert className="w-4 h-4 text-amber-cta" />
                      <span>
                        {locale === 'id' ? 'Nilai ganti rugi unit:' : 'Replacement value:'}{' '}
                        {formatRupiah(detail.replacementCost)}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-auto pt-2 flex flex-col sm:flex-row items-stretch gap-3">
              <div className="flex items-center justify-center border border-border-line rounded-lg bg-stone-bg shrink-0">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-3 hover:bg-surface rounded-l-lg"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 font-mono font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, data.availableStock), q + 1))}
                  className="p-3 hover:bg-surface rounded-r-lg"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={!stockReady}
                onClick={handleAdd}
                className="flex-1 min-h-14 py-3 px-5 rounded-xl bg-pine hover:bg-pine-dark disabled:bg-border-line disabled:text-ink-muted text-white text-base font-extrabold inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 shadow-lg shadow-pine/15"
              >
                <ShoppingCart className="w-5 h-5" />
                {!stockReady
                  ? t.outOfStock
                  : `${t.addToCart} • ${formatRupiah(data.price * qty)}${isRent ? t.perDay : ''}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function FeatureCard({ icon, title, subtitle }: FeatureCardProps) {
  return (
    <div className="rounded-xl border border-border-line bg-stone-bg p-3 text-center">
      <span className="flex justify-center text-pine mb-1.5">{icon}</span>
      <p className="font-bold text-xs text-ink">{title}</p>
      <p className="text-[10px] text-ink-muted uppercase tracking-wider mt-0.5">{subtitle}</p>
    </div>
  )
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="grid grid-cols-3 gap-3 px-4 py-3 border-b last:border-b-0 border-border-line text-xs">
      <span className="font-semibold text-ink-muted">{label}</span>
      <span className="col-span-2 font-semibold text-ink leading-relaxed">{value}</span>
    </div>
  )
}

interface FeatureCardProps {
  icon: ReactNode
  title: string
  subtitle: string
}

interface DetailRowProps {
  label: string
  value: string
}

interface GearDetailModalProps {
  summary: GearSummary | null
  onClose: () => void
}
