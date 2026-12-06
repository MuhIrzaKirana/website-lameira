import { useEffect, useState, type FormEvent } from 'react'
import { Check, Copy, ExternalLink, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useAuth } from '../auth/authStore'
import { useI18n } from '../i18n/i18n'
import { applyGearImageFallback, formatRupiah, resolveGearImageUrl, toDateTimeLocalInput } from '../lib/format'
import { rentalApi } from '../rental/rentalApi'
import { useCart } from '../rental/cartStore'
import type { BookingResult } from '../interface'

export function CartDrawer() {
  const { locale, t } = useI18n()
  const { user } = useAuth()
  const {
    items,
    pickupAt,
    returnAt,
    totals,
    isOpen,
    closeCart,
    setWindow,
    setQuantity,
    removeItem,
    clearCart,
  } = useCart()

  const [customerName, setCustomerName] = useState('')
  const [customerWhatsapp, setCustomerWhatsapp] = useState('')
  const [customerNotes, setCustomerNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookingDone, setBookingDone] = useState<BookingResult | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!user) return
    setCustomerName((prev) => prev || user.fullName)
    setCustomerWhatsapp((prev) => prev || user.whatsappNumber)
  }, [user])

  if (!isOpen) return null

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault()
    if (items.length === 0) return
    setError(null)
    setSubmitting(true)
    try {
      const res = await rentalApi.createBooking({
        customerName: customerName.trim(),
        customerWhatsapp: customerWhatsapp.trim(),
        pickupAt,
        returnAt,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customerNotes: customerNotes.trim() || null,
      })
      setBookingDone(res)
      clearCart()
      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses booking')
    } finally {
      setSubmitting(false)
    }
  }

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code).catch(() => undefined)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const resetAndClose = () => {
    setBookingDone(null)
    setError(null)
    closeCart()
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/55 flex justify-end" onClick={resetAndClose}>
      <aside
        className="w-full max-w-lg bg-surface h-full border-l border-border-line flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 bg-pine text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-cta" />
            <h2 className="font-bold text-sm sm:text-base">{t.cartTitle}</h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1 rounded-md border border-white/25 hover:bg-white/10"
            aria-label="Close Cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {bookingDone ? (
            <div className="bg-stone-bg border border-border-line rounded-md p-4 space-y-4">
              <div className="flex items-center gap-2 text-rent-fg font-bold text-sm">
                <Check className="w-5 h-5" />
                <span>
                  {locale === 'id' ? 'Draf Pesanan Tercatat di Database!' : 'Booking Draft Saved!'}
                </span>
              </div>

              <div className="bg-surface border border-border-line rounded-md p-3 flex items-center justify-between">
                <div>
                  <span className="text-xs text-ink-muted block">Kode Booking</span>
                  <span className="font-mono font-bold text-base text-ink">{bookingDone.bookingCode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(bookingDone.bookingCode)}
                  className="px-2.5 py-1.5 rounded border border-border-line bg-stone-bg text-xs font-semibold inline-flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-rent-fg" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Tersalin' : 'Salin'}
                </button>
              </div>

              <div className="text-xs text-ink-muted space-y-1 font-mono">
                <p>
                  {t.durationBadge}: {bookingDone.durationDays} {t.daysUnit}
                </p>
                <p className="text-sm font-bold text-ink">
                  {t.grandTotalLabel}: {formatRupiah(bookingDone.totalAmount)}
                </p>
              </div>

              <a
                href={bookingDone.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-md bg-amber-cta hover:bg-amber-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{locale === 'id' ? 'Buka Chat WhatsApp Admin' : 'Open Admin WhatsApp'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={() => setBookingDone(null)}
                className="w-full py-2 rounded-md border border-border-line bg-surface text-xs font-semibold text-ink"
              >
                {locale === 'id' ? 'Buat Pesanan Lain' : 'Start Another Booking'}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 text-ink-muted/50 mx-auto" />
              <p className="text-sm text-ink-muted max-w-xs mx-auto">{t.cartEmpty}</p>
            </div>
          ) : (
            <>
              <div className="bg-stone-bg border border-border-line rounded-md p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-ink-muted block mb-1">{t.pickupLabel}</span>
                    <input
                      type="datetime-local"
                      value={toDateTimeLocalInput(pickupAt)}
                      onChange={(e) => e.target.value && setWindow(new Date(e.target.value).toISOString(), returnAt)}
                      className="w-full px-2.5 py-1.5 rounded border border-border-line bg-surface font-mono text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-ink-muted block mb-1">{t.returnLabel}</span>
                    <input
                      type="datetime-local"
                      value={toDateTimeLocalInput(returnAt)}
                      onChange={(e) => e.target.value && setWindow(pickupAt, new Date(e.target.value).toISOString())}
                      className="w-full px-2.5 py-1.5 rounded border border-border-line bg-surface font-mono text-xs"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-border-line">
                  <span className="text-ink-muted">{t.durationBadge}</span>
                  <span className="font-mono font-bold text-pine">
                    {totals.durationDays} {t.daysUnit}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {items.map((item) => {
                  const isRent = item.transactionType === 'sewa'
                  const lineTotal = isRent
                    ? item.unitPrice * item.quantity * totals.durationDays
                    : item.unitPrice * item.quantity

                  return (
                    <div
                      key={item.productId}
                      className="p-3 rounded-md border border-border-line bg-surface flex items-start justify-between gap-3"
                    >
                      <div className="w-14 aspect-[4/3] rounded border border-border-line bg-stone-bg overflow-hidden shrink-0">
                        <img
                          src={resolveGearImageUrl(item.primaryImageUrl)}
                          alt={item.name}
                          onError={applyGearImageFallback}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isRent ? 'bg-rent-bg text-rent-fg' : 'bg-buy-bg text-buy-fg'
                            }`}
                          >
                            {isRent ? t.badgeRent : t.badgeBuy}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">{item.sku}</span>
                        </div>
                        <p className="font-bold text-sm text-ink truncate">{item.name}</p>
                        <p className="font-mono text-xs text-ink-muted">
                          {formatRupiah(item.unitPrice)} × {item.quantity}
                          {isRent ? ` × ${totals.durationDays} ${t.daysUnit}` : ''} ={' '}
                          <strong className="text-ink">{formatRupiah(lineTotal)}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center border border-border-line rounded bg-stone-bg">
                          <button
                            type="button"
                            onClick={() => setQuantity(item.productId, item.quantity - 1)}
                            className="p-1 hover:bg-surface"
                            aria-label="Kurangi"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-mono text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(item.productId, item.quantity + 1)}
                            className="p-1 hover:bg-surface"
                            aria-label="Tambah"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="p-1.5 rounded border border-border-line text-ink-muted hover:text-red-600 hover:border-red-300"
                          aria-label="Hapus item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="p-3 rounded-md bg-stone-bg border border-border-line space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-muted">
                    {t.rentSubtotalLabel} ({totals.durationDays} {t.daysUnit})
                  </span>
                  <span className="font-mono font-semibold">{formatRupiah(totals.rentSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">{t.buySubtotalLabel}</span>
                  <span className="font-mono font-semibold">{formatRupiah(totals.buySubtotal)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border-line text-sm font-bold text-ink">
                  <span>{t.grandTotalLabel}</span>
                  <span className="font-mono text-pine">{formatRupiah(totals.totalAmount)}</span>
                </div>
              </div>

              <form onSubmit={handleCheckout} className="space-y-3 pt-2 border-t border-border-line">
                <h3 className="font-bold text-sm text-ink">{t.checkoutHeading}</h3>

                {error && (
                  <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <label className="block">
                  <span className="text-xs font-semibold text-ink-muted block mb-1">{t.customerNameLabel} *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3 py-2 rounded-md border border-border-line bg-surface text-sm focus:outline-none focus:border-pine"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-ink-muted block mb-1">{t.customerWaLabel} *</span>
                  <input
                    type="tel"
                    required
                    value={customerWhatsapp}
                    onChange={(e) => setCustomerWhatsapp(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full px-3 py-2 rounded-md border border-border-line bg-surface font-mono text-sm focus:outline-none focus:border-pine"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-ink-muted block mb-1">{t.customerNotesLabel}</span>
                  <textarea
                    rows={2}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Contoh: Ambil jam 10 pagi untuk pendakian Merbabu"
                    className="w-full px-3 py-2 rounded-md border border-border-line bg-surface text-sm focus:outline-none focus:border-pine"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-md bg-amber-cta hover:bg-amber-hover disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{submitting ? 'Membuat Kode Booking...' : t.checkoutWaBtn}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
