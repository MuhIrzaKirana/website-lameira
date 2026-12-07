import { useEffect, useState } from 'react'
import { Calculator, Check, ChevronDown, MessageCircle, Plus, Save, Search, Trash2, X } from 'lucide-react'
import { storeConfig } from '../../config/storeConfig'
import { gearApi } from '../../gear/gearApi'
import { applyGearImageFallback, buildWhatsappDirectUrl, formatDateTimeWib, formatRupiah, resolveGearImageUrl, toDateTimeLocalInput } from '../../lib/format'
import { rentalApi } from '../../rental/rentalApi'
import type { GearSummary, GuaranteeType, PaymentMethod, Rental, RentalStatus } from '../../interface'

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Pending' },
  { key: 'booked', label: 'Booked' },
  { key: 'active', label: 'Active (Disewa)' },
  { key: 'returned', label: 'Returned' },
  { key: 'cancelled', label: 'Cancelled' },
]

const NEXT_ACTIONS: Record<RentalStatus, { status: RentalStatus; label: string; style: string }[]> = {
  pending: [
    { status: 'booked', label: 'Konfirmasi Booking (Booked)', style: 'bg-buy-fg text-white' },
    { status: 'active', label: 'Serahkan Alat (Active)', style: 'bg-pine text-white' },
    { status: 'cancelled', label: 'Batalkan', style: 'bg-red-600 text-white' },
  ],
  booked: [
    { status: 'active', label: 'Serahkan Alat ke Penyewa (Active)', style: 'bg-pine text-white' },
    { status: 'cancelled', label: 'Batalkan Booking', style: 'bg-red-600 text-white' },
  ],
  active: [{ status: 'returned', label: 'Alat Kembali & Selesai (Returned)', style: 'bg-rent-fg text-white' }],
  returned: [],
  cancelled: [],
}

const LATE_FEE_PER_DAY = 10_000
const OPERATING_CLOSE_HOUR = 20

export function AdminRentalsTab() {
  const [rentals, setRentals] = useState<Rental[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, OrderDraft>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ id: string; kind: 'ok' | 'err'; text: string } | null>(null)
  const [addPickerId, setAddPickerId] = useState<string | null>(null)
  const [addSearch, setAddSearch] = useState('')
  const [addQuantity, setAddQuantity] = useState(1)
  const [addCatalog, setAddCatalog] = useState<GearSummary[]>([])
  const [addLoading, setAddLoading] = useState(false)
  const [addBusyKey, setAddBusyKey] = useState<string | null>(null)
  const [exchangeItemId, setExchangeItemId] = useState<string | null>(null)
  const [exchangeSearch, setExchangeSearch] = useState('')
  const [exchangeCatalog, setExchangeCatalog] = useState<GearSummary[]>([])
  const [exchangeLoading, setExchangeLoading] = useState(false)
  const [exchangeBusyKey, setExchangeBusyKey] = useState<string | null>(null)

  const loadRentals = async () => {
    const rows = await rentalApi.adminList({
      status: statusFilter,
      search: search.trim() || undefined,
    })
    setRentals(rows)
    if (!expandedId && rows.length > 0) initDraft(rows[0])
  }

  useEffect(() => {
    loadRentals().catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search])

  useEffect(() => {
    if (!addPickerId) {
      setAddCatalog([])
      return
    }
    const rental = rentals.find((item) => item.id === addPickerId)
    if (!rental) return
    let cancelled = false
    setAddLoading(true)
    gearApi
      .adminList({
        pickupAt: rental.pickupAt,
        returnAt: rental.returnAt,
        search: addSearch.trim() || undefined,
      })
      .then((rows) => {
        if (!cancelled) setAddCatalog(rows.filter((item) => item.isActive))
      })
      .catch(() => {
        if (!cancelled) setAddCatalog([])
      })
      .finally(() => {
        if (!cancelled) setAddLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [addPickerId, addSearch, rentals])

  useEffect(() => {
    if (!exchangeItemId) {
      setExchangeCatalog([])
      return
    }
    const rental = rentals.find((item) => item.items.some((line) => line.id === exchangeItemId))
    const currentItem = rental?.items.find((line) => line.id === exchangeItemId)
    if (!rental || !currentItem) return
    let cancelled = false
    setExchangeLoading(true)
    gearApi
      .adminList({
        pickupAt: rental.pickupAt,
        returnAt: rental.returnAt,
        search: exchangeSearch.trim() || undefined,
      })
      .then((rows) => {
        if (!cancelled) {
          setExchangeCatalog(rows.filter((item) => item.isActive && item.id !== currentItem.productId))
        }
      })
      .catch(() => {
        if (!cancelled) setExchangeCatalog([])
      })
      .finally(() => {
        if (!cancelled) setExchangeLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [exchangeItemId, exchangeSearch, rentals])

  const initDraft = (r: Rental) => {
    setExpandedId((prev) => (prev === r.id ? null : r.id))
    setDrafts((prev) => ({
      ...prev,
      [r.id]: prev[r.id] ?? {
        guaranteeType: r.guaranteeType ?? 'E-KTP',
        guaranteeNumber: r.guaranteeNumber ?? '',
        paymentMethod: r.paymentMethod ?? null,
        actualPickupAt: r.actualPickupAt ? toDateTimeLocalInput(r.actualPickupAt) : '',
        actualReturnAt: r.actualReturnAt ? toDateTimeLocalInput(r.actualReturnAt) : '',
        agreedAmount: String(r.agreedAmount ?? r.totalAmount),
        penaltyFee: r.penaltyFee,
        adminNotes: r.adminNotes ?? '',
        conditions: Object.fromEntries(
          r.items.map((it) => [
            it.id,
            {
              checkoutCondition: it.checkoutCondition,
              returnCondition: it.returnCondition ?? '',
              damageFee: 0,
            },
          ]),
        ),
      },
    }))
  }

  const updateDraft = (id: string, patch: Partial<OrderDraft>) => {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }

  const syncDraftItems = (rentalId: string, updated: Rental) => {
    setDrafts((prev) => {
      const draft = prev[rentalId]
      if (!draft) return prev
      const conditions = Object.fromEntries(
        updated.items.map((item) => [
          item.id,
          draft.conditions[item.id] ?? {
            checkoutCondition: item.checkoutCondition,
            returnCondition: item.returnCondition ?? '',
            damageFee: 0,
          },
        ]),
      )
      return { ...prev, [rentalId]: { ...draft, conditions } }
    })
  }

  const addItemToRental = async (rental: Rental, product: GearSummary) => {
    const busyKey = `${rental.id}:${product.id}`
    setAddBusyKey(busyKey)
    setFeedback(null)
    try {
      const updated = await rentalApi.adminAddItems(rental.id, {
        items: [{ productId: product.id, quantity: addQuantity }],
      })
      setRentals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      syncDraftItems(rental.id, updated)
      setFeedback({
        id: rental.id,
        kind: 'ok',
        text: `${product.name} berhasil ditambahkan. Total pesanan menjadi ${formatRupiah(updated.totalAmount)}.`,
      })
    } catch (err) {
      setFeedback({
        id: rental.id,
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menambahkan alat ke pesanan',
      })
    } finally {
      setAddBusyKey(null)
    }
  }

  const exchangeItemInRental = async (rental: Rental, oldItem: Rental['items'][number], replacement: GearSummary) => {
    const busyKey = `${rental.id}:${oldItem.id}:${replacement.id}`
    setExchangeBusyKey(busyKey)
    setFeedback(null)
    try {
      const updated = await rentalApi.adminExchangeItem(rental.id, {
        itemId: oldItem.id,
        replacementProductId: replacement.id,
      })
      const difference = updated.totalAmount - rental.totalAmount
      const differenceText = difference > 0
        ? `Tambah ${formatRupiah(difference)}`
        : difference < 0
          ? `Berkurang ${formatRupiah(Math.abs(difference))}`
          : 'Total tetap'
      setRentals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      syncDraftItems(rental.id, updated)
      setExchangeItemId(null)
      setFeedback({
        id: rental.id,
        kind: 'ok',
        text: `${oldItem.productName} ditukar menjadi ${replacement.name}. ${differenceText}. Total sekarang ${formatRupiah(updated.totalAmount)}.`,
      })
    } catch (err) {
      setFeedback({
        id: rental.id,
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menukar alat',
      })
    } finally {
      setExchangeBusyKey(null)
    }
  }

  const applyComputedPenalty = (r: Rental, calc: PenaltyCalculation) => {
    const draft = drafts[r.id]
    if (!draft) return
    const summaryNote = `[Hitung Keterlambatan/Kondisi] ${calc.lateDays} hari terlambat = ${formatRupiah(calc.lateFee)}; biaya perbaikan/penggantian = ${formatRupiah(calc.damageTotal)}; total = ${formatRupiah(calc.totalPenalty)}`
    updateDraft(r.id, {
      penaltyFee: calc.totalPenalty,
      adminNotes: draft.adminNotes ? `${draft.adminNotes.replace(/\[Hitung (Denda|Kerusakan\/Hilang|Keterlambatan\/Kondisi)\].*$/, '').trim()} ${summaryNote}`.trim() : summaryNote,
    })
  }

  const saveOrder = async (rental: Rental, nextStatus?: RentalStatus) => {
    const draft = drafts[rental.id]
    if (!draft) return
    setSavingId(rental.id)
    setFeedback(null)
    try {
      const updated = await rentalApi.adminUpdateStatus(rental.id, {
        status: nextStatus ?? rental.status,
        guaranteeType: draft.guaranteeNumber.trim() ? draft.guaranteeType : rental.guaranteeType,
        guaranteeNumber: draft.guaranteeNumber.trim() || null,
        paymentMethod: draft.paymentMethod,
        actualPickupAt: draft.actualPickupAt ? new Date(draft.actualPickupAt).toISOString() : null,
        actualReturnAt: draft.actualReturnAt ? new Date(draft.actualReturnAt).toISOString() : null,
        agreedAmount: Math.max(0, Number(draft.agreedAmount) || 0),
        penaltyFee: Number(draft.penaltyFee) || 0,
        adminNotes: draft.adminNotes.trim() || null,
        itemConditions: Object.entries(draft.conditions).map(([itemId, c]) => ({
          itemId,
          checkoutCondition: c.checkoutCondition,
          returnCondition: c.returnCondition.trim() || null,
        })),
      })
      setRentals((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      setFeedback({
        id: rental.id,
        kind: 'ok',
        text: nextStatus
          ? `Status pesanan ${rental.bookingCode} diperbarui ke ${nextStatus.toUpperCase()}.`
          : 'Data jaminan, checklist kondisi & biaya kerusakan tersimpan.',
      })
    } catch (err) {
      setFeedback({
        id: rental.id,
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal memperbarui pesanan',
      })
    } finally {
      setSavingId(null)
    }
  }

  const deleteCancelled = async (rental: Rental) => {
    const confirmed = window.confirm(
      `Hapus permanen pesanan ${rental.bookingCode}? Data pesanan dan seluruh detail itemnya tidak dapat dipulihkan.`,
    )
    if (!confirmed) return

    setSavingId(rental.id)
    setFeedback(null)
    try {
      await rentalApi.adminDeleteCancelled(rental.id)
      setRentals((prev) => prev.filter((item) => item.id !== rental.id))
      setExpandedId((prev) => (prev === rental.id ? null : prev))
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[rental.id]
        return next
      })
    } catch (err) {
      setFeedback({
        id: rental.id,
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus pesanan permanen',
      })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-surface border border-border-line rounded-md p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border shrink-0 ${
                statusFilter === tab.key
                  ? 'bg-pine text-white border-pine'
                  : 'bg-stone-bg text-ink border-border-line hover:border-pine'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode LMR-..., nama, WA..."
            className="w-full pl-9 pr-3 py-1.5 rounded-md border border-border-line bg-stone-bg text-xs font-mono"
          />
        </div>
      </div>

      {rentals.length === 0 ? (
        <div className="bg-surface border border-border-line rounded-md p-10 text-center text-sm text-ink-muted">
          Tidak ada pesanan pada filter ini.
        </div>
      ) : (
        <div className="space-y-3">
          {rentals.map((r) => {
            const expanded = expandedId === r.id
            const draft = drafts[r.id]
            const busy = savingId === r.id
            const calc = draft ? computePenalty(r, draft) : null
            const exchangeItem = r.items.find((item) => item.id === exchangeItemId)

            return (
              <div key={r.id} className="bg-surface border border-border-line rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => initDraft(r)}
                  className="w-full p-4 text-left flex flex-wrap items-center justify-between gap-3 hover:bg-stone-bg/60"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-sm text-ink">{r.bookingCode}</span>
                      <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${badgeClass(r.status)}`}>
                        {r.status.toUpperCase()}
                      </span>
                      {r.guaranteeType && r.guaranteeNumber && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-pine-soft text-pine font-semibold">
                          Jaminan: {r.guaranteeType} ({r.guaranteeNumber})
                        </span>
                      )}
                      {r.paymentMethod && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-buy-bg text-buy-fg font-semibold">
                          Bayar: {paymentMethodLabel(r.paymentMethod)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted">
                      <strong className="text-ink">{r.customerName}</strong> • WA{' '}
                      <span className="font-mono">{r.customerWhatsapp}</span> • Ambil {formatDateTimeWib(r.pickupAt)} →
                      Kembali {formatDateTimeWib(r.returnAt)} ({r.durationDays} hari)
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-mono font-bold text-sm text-ink block">{formatRupiah(r.agreedAmount)}</span>
                      {r.agreedAmount !== r.totalAmount && (
                        <span className="font-mono text-[10px] text-ink-muted block">
                          Katalog {formatRupiah(r.totalAmount)}
                        </span>
                      )}
                      {r.penaltyFee > 0 && (
                        <span className="font-mono text-[11px] text-red-700">
                          +Denda/kondisi {formatRupiah(r.penaltyFee)}
                        </span>
                      )}
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </div>
                </button>

                {expanded && draft && calc && (
                  <div className="p-4 bg-stone-bg border-t border-border-line space-y-4">
                    {feedback?.id === r.id && (
                      <div
                        className={`p-2.5 rounded border text-xs font-medium flex items-center gap-1.5 ${
                          feedback.kind === 'ok'
                            ? 'bg-rent-bg text-rent-fg border-green-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {feedback.kind === 'ok' && <Check className="w-4 h-4" />}
                        <span>{feedback.text}</span>
                      </div>
                    )}

                    {['pending', 'booked', 'active'].includes(r.status) && (
                      <div className="bg-surface rounded-md border border-border-line p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-sm text-ink">Tambah Alat ke Pesanan Ini</h3>
                            <p className="text-xs text-ink-muted mt-0.5">
                              Tambahkan sewa tambahan saat customer datang ke basecamp. Total dan stok diperbarui otomatis.
                            </p>
                          </div>
                          {addPickerId === r.id ? (
                            <button
                              type="button"
                              onClick={() => setAddPickerId(null)}
                              className="px-3 py-1.5 rounded-md border border-border-line bg-stone-bg hover:border-pine text-ink text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <X className="w-3.5 h-3.5" />
                              Tutup Katalog
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAddPickerId(r.id)
                                setAddSearch('')
                                setAddQuantity(1)
                              }}
                              className="px-3 py-1.5 rounded-md bg-pine hover:bg-pine-dark text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Pilih Alat Tambahan
                            </button>
                          )}
                        </div>

                        {addPickerId === r.id && (
                          <div className="space-y-3 pt-2 border-t border-border-line">
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="relative flex-1">
                                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type="search"
                                  value={addSearch}
                                  onChange={(event) => setAddSearch(event.target.value)}
                                  placeholder="Cari nama alat atau SKU..."
                                  className="w-full pl-9 pr-3 py-2 rounded-md border border-border-line bg-stone-bg text-xs"
                                />
                              </div>
                              <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-border-line bg-stone-bg text-xs font-semibold shrink-0">
                                Qty
                                <input
                                  type="number"
                                  min="1"
                                  max="500"
                                  value={addQuantity}
                                  onChange={(event) => setAddQuantity(Math.max(1, Number(event.target.value) || 1))}
                                  className="w-14 bg-transparent font-mono text-center outline-none"
                                />
                              </label>
                            </div>

                            {addLoading ? (
                              <div className="py-5 text-center text-xs text-ink-muted">Memuat katalog dan stok...</div>
                            ) : addCatalog.length === 0 ? (
                              <div className="py-5 text-center text-xs text-ink-muted">Alat aktif tidak ditemukan.</div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                                {addCatalog.map((product) => {
                                  const busyKey = `${r.id}:${product.id}`
                                  const outOfStock = product.availableStock < addQuantity
                                  return (
                                    <div key={product.id} className="border border-border-line rounded-md p-2.5 flex items-center gap-2.5 bg-stone-bg">
                                      <img
                                        src={resolveGearImageUrl(product.primaryImageUrl)}
                                        alt={product.name}
                                        onError={applyGearImageFallback}
                                        className="w-12 h-12 rounded object-cover border border-border-line shrink-0"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-xs text-ink truncate">{product.name}</p>
                                        <p className="font-mono text-[11px] text-ink-muted">
                                          {product.sku} • {formatRupiah(product.price)}{product.transactionType === 'sewa' ? '/hari' : '/unit'}
                                        </p>
                                        <p className={`font-mono text-[11px] ${outOfStock ? 'text-red-700' : 'text-pine'}`}>
                                          Stok tambahan: {product.availableStock}
                                        </p>
                                      </div>
                                      <button
                                        type="button"
                                        disabled={outOfStock || addBusyKey === busyKey}
                                        onClick={() => void addItemToRental(r, product)}
                                        className="px-2.5 py-1.5 rounded-md bg-amber-cta hover:bg-amber-hover disabled:bg-border-line disabled:text-ink-muted text-white text-[11px] font-bold shrink-0"
                                      >
                                        {addBusyKey === busyKey ? '...' : '+ Tambah'}
                                      </button>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Actual pickup & agreed final price */}
                    <div className="bg-surface p-3.5 rounded-md border border-border-line space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-line">
                        <div>
                          <h3 className="font-bold text-xs sm:text-sm text-ink">Pengambilan & Harga Kesepakatan</h3>
                          <p className="text-[11px] text-ink-muted mt-0.5">
                            Jadwal booking tetap dipakai untuk durasi dan stok. Waktu aktual hanya untuk catatan operasional.
                          </p>
                        </div>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-stone-bg text-ink-muted font-semibold">
                          Jadwal: {formatDateTimeWib(r.pickupAt)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <label className="md:col-span-4 block">
                          <span className="text-xs font-semibold text-ink-muted block mb-1">Waktu Pengambilan Aktual</span>
                          <input
                            type="datetime-local"
                            value={draft.actualPickupAt}
                            onChange={(e) => updateDraft(r.id, { actualPickupAt: e.target.value })}
                            className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg font-mono text-xs"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => updateDraft(r.id, { actualPickupAt: toDateTimeLocalInput(new Date().toISOString()) })}
                          className="md:col-span-2 py-2 px-3 rounded-md border border-border-line bg-stone-bg hover:border-pine text-ink text-xs font-bold"
                        >
                          Gunakan Sekarang
                        </button>
                        <label className="md:col-span-3 block">
                          <span className="text-xs font-semibold text-ink-muted block mb-1">Harga Katalog / Booking (Rp)</span>
                          <input
                            type="text"
                            value={formatRupiah(r.totalAmount)}
                            readOnly
                            className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg font-mono text-xs text-ink-muted"
                          />
                        </label>
                        <label className="md:col-span-3 block">
                          <span className="text-xs font-semibold text-ink-muted block mb-1">Harga Kesepakatan / Final (Rp)</span>
                          <input
                            type="number"
                            min="0"
                            value={draft.agreedAmount}
                            onChange={(e) => updateDraft(r.id, { agreedAmount: e.target.value })}
                            className="w-full px-2.5 py-2 rounded border border-pine bg-stone-bg font-mono text-xs font-bold text-pine"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Late Return, Damage & Loss Calculator */}
                    <div className="bg-surface p-3.5 rounded-md border border-border-line space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-line">
                        <div className="flex items-center gap-2">
                          <Calculator className="w-4 h-4 text-amber-cta" />
                          <h3 className="font-bold text-xs sm:text-sm text-ink">
                            Kalkulator Keterlambatan & Kondisi Alat
                          </h3>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-stone-bg text-ink-muted font-semibold">
                            Toleransi 1 hari operasional • Rp10.000 / hari
                          </span>
                        </div>
                        <span className="font-mono text-xs text-pine font-semibold">Denda dihitung otomatis</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <label className="md:col-span-5 block">
                          <span className="text-xs font-semibold text-ink-muted block mb-1">
                            Waktu Pengembalian Aktual
                          </span>
                          <input
                            type="datetime-local"
                            value={draft.actualReturnAt}
                            onChange={(e) => updateDraft(r.id, { actualReturnAt: e.target.value })}
                            className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg font-mono text-xs"
                          />
                          <span className="text-[11px] text-ink-muted block mt-1">
                            Jadwal kembali: {formatDateTimeWib(r.returnAt)}
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => updateDraft(r.id, { actualReturnAt: toDateTimeLocalInput(new Date().toISOString()) })}
                          className="md:col-span-2 py-2 px-3 rounded-md border border-border-line bg-stone-bg hover:border-pine text-ink text-xs font-bold"
                        >
                          Gunakan Sekarang
                        </button>

                        <div className="md:col-span-5 p-2.5 rounded bg-stone-bg border border-border-line text-xs">
                          <div className="flex justify-between font-mono">
                            <span className="text-ink-muted">Hari terlambat:</span>
                            <strong className="text-ink">{calc.lateDays} hari</strong>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-ink-muted">Denda keterlambatan:</span>
                            <strong className="text-red-700">{formatRupiah(calc.lateFee)}</strong>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-ink-muted">Kerusakan / penggantian:</span>
                            <strong className="text-ink">{formatRupiah(calc.damageTotal)}</strong>
                          </div>
                          <div className="flex justify-between font-mono border-t border-border-line mt-1 pt-1">
                            <span className="font-semibold text-ink-muted">Total biaya:</span>
                            <strong className="text-ink">{formatRupiah(calc.totalPenalty)}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                        <p className="md:col-span-8 text-[11px] text-ink-muted">
                          Toleransi diberikan selama satu hari operasional berikutnya, pukul 09.00–20.00 WIB. Setelah pukul 20.00 pada hari toleransi, denda Rp10.000 untuk setiap hari keterlambatan. Kerusakan ringan dikenakan biaya perbaikan; hilang atau rusak berat mengganti sesuai nilai barang.
                        </p>

                        <div className="md:col-span-4">
                          <button
                            type="button"
                            onClick={() => applyComputedPenalty(r, calc)}
                            className="w-full py-2.5 px-3 rounded-md bg-amber-cta hover:bg-amber-hover text-white text-xs font-bold"
                          >
                            Terapkan {formatRupiah(calc.totalPenalty)}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Guarantee & financial inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 bg-surface p-3.5 rounded-md border border-border-line">
                      <label className="lg:col-span-2 block">
                        <span className="text-xs font-semibold text-ink-muted block mb-1">
                          Kartu Jaminan *
                        </span>
                        <select
                          value={draft.guaranteeType}
                          onChange={(e) =>
                            updateDraft(r.id, { guaranteeType: e.target.value as GuaranteeType })
                          }
                          className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg text-xs font-bold"
                        >
                          {(['E-KTP', 'SIM', 'KTM', 'PASPOR'] as const).map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="lg:col-span-3 block">
                        <span className="text-xs font-semibold text-ink-muted block mb-1">
                          Nomor Identitas Dititipkan *
                        </span>
                        <input
                          type="text"
                          value={draft.guaranteeNumber}
                          onChange={(e) => updateDraft(r.id, { guaranteeNumber: e.target.value })}
                          placeholder="Wajib diisi saat Active"
                          className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg font-mono text-xs"
                        />
                      </label>

                      <label className="lg:col-span-2 block">
                        <span className="text-xs font-semibold text-ink-muted block mb-1">
                          Metode Pembayaran
                        </span>
                        <select
                          value={draft.paymentMethod ?? ''}
                          onChange={(e) =>
                            updateDraft(r.id, { paymentMethod: (e.target.value || null) as PaymentMethod | null })
                          }
                          className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg text-xs font-bold"
                        >
                          <option value="">Belum dipilih</option>
                          <option value="tunai">Tunai</option>
                          <option value="qris">QRIS</option>
                          <option value="transfer">Transfer</option>
                        </select>
                      </label>

                      <label className="lg:col-span-2 block">
                        <span className="text-xs font-semibold text-ink-muted block mb-1">
                          Total Denda & Kondisi (Rp)
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={draft.penaltyFee}
                          onChange={(e) => updateDraft(r.id, { penaltyFee: Number(e.target.value) })}
                          className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg font-mono text-xs font-bold text-red-700"
                        />
                      </label>

                      <label className="lg:col-span-12 block">
                        <span className="text-xs font-semibold text-ink-muted block mb-1">Catatan Admin Basecamp</span>
                        <input
                          type="text"
                          value={draft.adminNotes}
                          onChange={(e) => updateDraft(r.id, { adminNotes: e.target.value })}
                          placeholder="Catatan internal kondisi barang / rincian biaya perbaikan..."
                          className="w-full px-2.5 py-2 rounded border border-border-line bg-stone-bg text-xs"
                        />
                      </label>
                    </div>

                    {/* Per-item condition & damage checklist */}
                    <div className="bg-surface rounded-md border border-border-line overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-stone-bg border-b border-border-line text-ink-muted">
                          <tr>
                            <th className="py-2 px-3">Item & Acuan Ganti Rugi</th>
                            <th className="py-2 px-3">Qty & Subtotal</th>
                            <th className="py-2 px-3">Kondisi Diambil</th>
                            <th className="py-2 px-3">Kondisi Kembali</th>
                            <th className="py-2 px-3">Biaya Rusak/Hilang (Rp)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-line">
                          {r.items.map((it) => {
                            const itemCond = draft.conditions[it.id] ?? {
                              checkoutCondition: it.checkoutCondition,
                              returnCondition: it.returnCondition ?? '',
                              damageFee: 0,
                            }
                            const unitReplace = it.replacementCost ?? 0
                            return (
                              <tr key={it.id}>
                                <td className="py-2 px-3">
                                  <p className="font-semibold text-ink">
                                    {it.productName}{' '}
                                    <span className="font-mono text-[11px] text-ink-muted">({it.productSku})</span>
                                  </p>
                                  {unitReplace > 0 && (
                                    <p className="font-mono text-[11px] text-ink-muted">
                                      Acuan ganti unit: {formatRupiah(unitReplace)}
                                    </p>
                                  )}
                                  {['pending', 'booked', 'active'].includes(r.status) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExchangeItemId((prev) => (prev === it.id ? null : it.id))
                                        setExchangeSearch('')
                                      }}
                                      className="mt-1 px-2 py-1 rounded border border-pine text-pine hover:bg-pine-soft text-[10px] font-bold inline-flex items-center gap-1"
                                    >
                                      <X className="w-3 h-3" />
                                      {exchangeItemId === it.id ? 'Tutup Tukar' : 'Tukar Alat'}
                                    </button>
                                  )}
                                </td>
                                <td className="py-2 px-3 font-mono">
                                  ×{it.quantity} • {formatRupiah(it.subtotal)}
                                </td>
                                <td className="py-2 px-3">
                                  <input
                                    type="text"
                                    value={itemCond.checkoutCondition}
                                    onChange={(e) =>
                                      updateDraft(r.id, {
                                        conditions: {
                                          ...draft.conditions,
                                          [it.id]: { ...itemCond, checkoutCondition: e.target.value },
                                        },
                                      })
                                    }
                                    className="w-full px-2 py-1 rounded border border-border-line bg-stone-bg text-xs"
                                  />
                                </td>
                                <td className="py-2 px-3 space-y-1">
                                  <input
                                    type="text"
                                    value={itemCond.returnCondition}
                                    placeholder="Lengkap & Bersih / Pasak hilang 1"
                                    onChange={(e) =>
                                      updateDraft(r.id, {
                                        conditions: {
                                          ...draft.conditions,
                                          [it.id]: { ...itemCond, returnCondition: e.target.value },
                                        },
                                      })
                                    }
                                    className="w-full px-2 py-1 rounded border border-border-line bg-stone-bg text-xs"
                                  />
                                  {unitReplace > 0 && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateDraft(r.id, {
                                            conditions: {
                                              ...draft.conditions,
                                              [it.id]: {
                                                ...itemCond,
                                                returnCondition: 'Lengkap & Baik',
                                                damageFee: 0,
                                              },
                                            },
                                          })
                                        }
                                        className="px-1.5 py-0.5 rounded bg-stone-bg border border-border-line text-[10px] font-semibold"
                                      >
                                        Baik
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateDraft(r.id, {
                                            conditions: {
                                              ...draft.conditions,
                                              [it.id]: {
                                                ...itemCond,
                                                returnCondition: 'Hilang / Rusak Berat (Ganti Unit)',
                                                damageFee: unitReplace,
                                              },
                                            },
                                          })
                                        }
                                        className="px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[10px] font-semibold"
                                      >
                                        Ganti 1 Unit
                                      </button>
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 px-3">
                                  <input
                                    type="number"
                                    min="0"
                                    step="5000"
                                    value={itemCond.damageFee}
                                    onChange={(e) =>
                                      updateDraft(r.id, {
                                        conditions: {
                                          ...draft.conditions,
                                          [it.id]: { ...itemCond, damageFee: Number(e.target.value) || 0 },
                                        },
                                      })
                                    }
                                    className="w-28 px-2 py-1 rounded border border-border-line bg-stone-bg font-mono text-xs"
                                  />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {exchangeItem && exchangeItemId === exchangeItem.id && ['pending', 'booked', 'active'].includes(r.status) && (
                      <div className="bg-surface rounded-md border border-pine/30 p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-sm text-ink">Tukar Alat</h3>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {exchangeItem.productName} ×{exchangeItem.quantity} akan diganti dengan alat pilihan baru. Stok dan selisih harga dihitung otomatis.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExchangeItemId(null)}
                            className="px-2.5 py-1.5 rounded-md border border-border-line bg-stone-bg hover:border-pine text-ink text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <X className="w-3.5 h-3.5" />
                            Batal
                          </button>
                        </div>

                        <div className="relative">
                          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={exchangeSearch}
                            onChange={(event) => setExchangeSearch(event.target.value)}
                            placeholder="Cari alat pengganti berdasarkan nama atau SKU..."
                            className="w-full pl-9 pr-3 py-2 rounded-md border border-border-line bg-stone-bg text-xs"
                          />
                        </div>

                        {exchangeLoading ? (
                          <div className="py-5 text-center text-xs text-ink-muted">Memeriksa stok alat pengganti...</div>
                        ) : exchangeCatalog.length === 0 ? (
                          <div className="py-5 text-center text-xs text-ink-muted">Alat pengganti aktif tidak ditemukan.</div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                            {exchangeCatalog.map((product) => {
                              const busyKey = `${r.id}:${exchangeItem.id}:${product.id}`
                              const outOfStock = product.availableStock < exchangeItem.quantity
                              return (
                                <div key={product.id} className="border border-border-line rounded-md p-2.5 flex items-center gap-2.5 bg-stone-bg">
                                  <img
                                    src={resolveGearImageUrl(product.primaryImageUrl)}
                                    alt={product.name}
                                    onError={applyGearImageFallback}
                                    className="w-12 h-12 rounded object-cover border border-border-line shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-xs text-ink truncate">{product.name}</p>
                                    <p className="font-mono text-[11px] text-ink-muted">
                                      {product.sku} • {formatRupiah(product.price)}{product.transactionType === 'sewa' ? '/hari' : '/unit'}
                                    </p>
                                    <p className={`font-mono text-[11px] ${outOfStock ? 'text-red-700' : 'text-pine'}`}>
                                      Stok pengganti: {product.availableStock}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={outOfStock || exchangeBusyKey === busyKey}
                                    onClick={() => void exchangeItemInRental(r, exchangeItem, product)}
                                    className="px-2.5 py-1.5 rounded-md bg-amber-cta hover:bg-amber-hover disabled:bg-border-line disabled:text-ink-muted text-white text-[11px] font-bold shrink-0"
                                  >
                                    {exchangeBusyKey === busyKey ? '...' : 'Tukar'}
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <a
                        href={buildWhatsappDirectUrl(
                          `Halo ${r.customerName}, ini Admin ${storeConfig.storeName} terkait pesanan *${r.bookingCode}* (Sewa: ${formatRupiah(r.totalAmount)}${Number(draft.penaltyFee) > 0 ? `, Denda/biaya kondisi alat: ${formatRupiah(Number(draft.penaltyFee))}` : ''}).`,
                          r.customerWhatsapp,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 rounded-md border border-pine text-pine hover:bg-pine-soft text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Hubungi WA Penyewa</span>
                      </a>

                      <div className="flex flex-wrap items-center gap-2">
                        {r.status === 'cancelled' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => deleteCancelled(r)}
                            className="px-3.5 py-2 rounded-md border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus Permanen</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => saveOrder(r)}
                          className="px-3.5 py-2 rounded-md border border-border-line bg-surface hover:border-pine text-ink text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Data & Biaya Kondisi</span>
                        </button>

                        {NEXT_ACTIONS[r.status].map((act) => (
                          <button
                            key={act.status}
                            type="button"
                            disabled={busy}
                            onClick={() => saveOrder(r, act.status)}
                            className={`px-3.5 py-2 rounded-md text-xs font-bold ${act.style}`}
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function computePenalty(rental: Rental, draft: OrderDraft): PenaltyCalculation {
  const scheduledReturn = Date.parse(rental.returnAt)
  const actualReturn = Date.parse(draft.actualReturnAt)
  const toleranceDeadline = Number.isNaN(scheduledReturn) ? NaN : nextOperatingDayEnd(new Date(scheduledReturn)).getTime()
  const lateDays = Number.isNaN(scheduledReturn) || Number.isNaN(actualReturn)
    ? 0
    : Math.max(0, Math.ceil((actualReturn - toleranceDeadline) / (24 * 3_600_000)))
  const lateFee = lateDays * LATE_FEE_PER_DAY
  const damageTotal = Object.values(draft.conditions).reduce((sum, c) => sum + (Number(c.damageFee) || 0), 0)
  return {
    lateDays,
    lateFee,
    damageTotal,
    totalPenalty: lateFee + damageTotal,
  }
}

function nextOperatingDayEnd(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date)
  const getPart = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return new Date(Date.UTC(getPart('year'), getPart('month') - 1, getPart('day') + 1, OPERATING_CLOSE_HOUR - 7))
}

function badgeClass(status: RentalStatus) {
  switch (status) {
    case 'booked':
      return 'bg-buy-bg text-buy-fg border border-blue-200'
    case 'active':
      return 'bg-rent-bg text-rent-fg border border-green-200'
    case 'returned':
      return 'bg-stone-bg text-ink border border-border-line'
    case 'cancelled':
      return 'bg-red-50 text-red-700 border border-red-200'
    default:
      return 'bg-amber-50 text-amber-800 border border-amber-200'
  }
}

function paymentMethodLabel(method: PaymentMethod) {
  if (method === 'qris') return 'QRIS'
  if (method === 'transfer') return 'Transfer'
  return 'Tunai'
}

interface OrderDraft {
  guaranteeType: GuaranteeType
  guaranteeNumber: string
  paymentMethod: PaymentMethod | null
  actualPickupAt: string
  actualReturnAt: string
  agreedAmount: string
  penaltyFee: number
  adminNotes: string
  conditions: Record<string, { checkoutCondition: string; returnCondition: string; damageFee: number }>
}

interface PenaltyCalculation {
  lateDays: number
  lateFee: number
  damageTotal: number
  totalPenalty: number
}
