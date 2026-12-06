import { useEffect, useMemo, useState } from 'react'
import { CheckSquare, CloudRain, Minus, Plus, RotateCcw, ShoppingBag, Square, Trash2, Users } from 'lucide-react'
import { DateWindowBar } from '../components/DateWindowBar'
import { ScrollReveal } from '../components/ScrollReveal'
import { TripGearPicker } from '../components/TripGearPicker'
import { gearApi } from '../gear/gearApi'
import { gearRegistry } from '../gear/gearRegistry'
import { useI18n } from '../i18n/i18n'
import { applyGearImageFallback, formatRupiah, resolveGearImageUrl } from '../lib/format'
import { useCart } from '../rental/cartStore'
import type { Category, GearSummary, Mountain, PlannedGearLine } from '../interface'

export function TripPlannerPage({ mountains, categories }: TripPlannerPageProps) {
  const { locale, t } = useI18n()
  const { pickupAt, returnAt, totals, addItem, openCart, syncStockFromCatalog } = useCart()

  const [catalog, setCatalog] = useState<GearSummary[]>([])
  const [mountainIdx, setMountainIdx] = useState(0)
  const [teamSize, setTeamSize] = useState(4)
  const [isWetCondition, setIsWetCondition] = useState(true)
  const [planLines, setPlanLines] = useState<PlannedGearLine[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [catalogLoading, setCatalogLoading] = useState(true)

  const selectedMountain = mountains[mountainIdx] ?? {
    id: 0,
    name: 'Gunung Prau',
    province: 'Jawa Tengah',
    elevationMasl: 2565,
    latitude: -7.187,
    longitude: 109.922,
  }

  useEffect(() => {
    let cancelled = false
    setCatalogLoading(true)

    gearApi
      .list({ pickupAt, returnAt })
      .then((rows) => {
        if (cancelled) return
        setCatalog(rows)
        syncStockFromCatalog(rows)
      })
      .catch(() => {
        if (!cancelled) setCatalog([])
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupAt, returnAt])

  useEffect(() => {
    if (catalog.length === 0) return
    const recommended = gearRegistry.buildExpeditionPlan(catalog, {
      teamSize,
      durationDays: totals.durationDays,
      elevationMasl: selectedMountain.elevationMasl,
      isWetCondition,
    })
    const catalogById = new Map(catalog.map((item) => [item.id, item]))

    setPlanLines((prev) => {
      const customLines = prev
        .filter((line) => line.isCustom)
        .map((line) => {
          const fresh = catalogById.get(line.productId)
          if (!fresh) return line
          return {
            ...line,
            unitPrice: fresh.price,
            availableStock: fresh.availableStock,
            recommendedQty: Math.max(1, Math.min(line.recommendedQty, Math.max(fresh.availableStock, 1))),
            selected: line.selected && fresh.availableStock > 0,
            primaryImageUrl: fresh.primaryImageUrl,
          }
        })

      const customIds = new Set(customLines.map((line) => line.productId))
      const dedupedRecommended = recommended.filter((line) => !customIds.has(line.productId))
      return [...dedupedRecommended, ...customLines]
    })
  }, [catalog, teamSize, totals.durationDays, selectedMountain.elevationMasl, isWetCondition])

  const toggleLine = (productId: string) => {
    setPlanLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, selected: !l.selected } : l)),
    )
  }

  const updateLineQty = (productId: string, delta: number, removeWhenZero = false) => {
    setPlanLines((prev) => {
      const target = prev.find((l) => l.productId === productId)
      if (!target) return prev
      const rawNext = target.recommendedQty + delta
      if (removeWhenZero && rawNext <= 0) {
        return prev.filter((l) => l.productId !== productId)
      }
      const nextQty = Math.max(1, Math.min(target.availableStock || 1, rawNext))
      return prev.map((l) =>
        l.productId === productId ? { ...l, recommendedQty: nextQty, selected: true } : l,
      )
    })
  }

  const removeLine = (productId: string) => {
    setPlanLines((prev) => prev.filter((l) => l.productId !== productId))
  }

  const handleAddCustomProduct = (product: GearSummary) => {
    if (product.availableStock <= 0) return
    setPlanLines((prev) => {
      if (prev.some((l) => l.productId === product.id)) return prev
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          transactionType: product.transactionType,
          unitPrice: product.price,
          availableStock: product.availableStock,
          recommendedQty: 1,
          reasonId: product.shortSpec,
          reasonEn: product.shortSpec,
          selected: true,
          isCustom: true,
          primaryImageUrl: product.primaryImageUrl,
        },
      ]
    })
  }

  const handleResetRecommendations = () => {
    if (catalog.length === 0) return
    const recommended = gearRegistry.buildExpeditionPlan(catalog, {
      teamSize,
      durationDays: totals.durationDays,
      elevationMasl: selectedMountain.elevationMasl,
      isWetCondition,
    })
    setPlanLines((prev) => {
      const customLines = prev.filter((line) => line.isCustom)
      const customIds = new Set(customLines.map((line) => line.productId))
      return [...recommended.filter((line) => !customIds.has(line.productId)), ...customLines]
    })
  }

  const summary = useMemo(() => {
    const active = planLines.filter((l) => l.selected && l.availableStock > 0)
    let rentTotal = 0
    let buyTotal = 0
    for (const line of active) {
      if (line.transactionType === 'sewa') {
        rentTotal += line.unitPrice * line.recommendedQty * totals.durationDays
      } else {
        buyTotal += line.unitPrice * line.recommendedQty
      }
    }
    return {
      count: active.length,
      rentTotal,
      buyTotal,
      grandTotal: rentTotal + buyTotal,
      perPerson: teamSize > 0 ? Math.round((rentTotal + buyTotal) / teamSize) : 0,
    }
  }, [planLines, totals.durationDays, teamSize])

  const addSelectedToCart = () => {
    const byId = new Map(catalog.map((c) => [c.id, c]))
    for (const line of planLines) {
      if (!line.selected || line.availableStock <= 0) continue
      const product = byId.get(line.productId)
      if (product) addItem(product, line.recommendedQty, false)
    }
    openCart()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 sm:pb-28 space-y-6">
      <ScrollReveal className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">
            {locale === 'id' ? 'Penyusun Rencana Logistik Pendakian' : 'Interactive Expedition Logistics Planner'}
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            {locale === 'id'
              ? 'Hitung kebutuhan tenda, alat tidur, set masak, serta tambahkan peralatan lain bebas dari seluruh katalog.'
              : 'Auto-calculate group shelter, sleep system, cooksets, and freely add any extra gear from the catalog.'}
          </p>
        </div>

        <DateWindowBar />
      </ScrollReveal>

      <ScrollReveal
        delayMs={60}
        className="bg-surface border border-border-line rounded-md p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <label className="md:col-span-5 block">
          <span className="text-xs font-semibold text-ink-muted block mb-1">
            {locale === 'id' ? 'Tujuan Gunung' : 'Destination Mountain'}
          </span>
          <select
            value={mountainIdx}
            onChange={(e) => setMountainIdx(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm font-medium"
          >
            {mountains.map((m, idx) => (
              <option key={m.id} value={idx}>
                {m.name} — {m.elevationMasl} m ASL ({m.province})
              </option>
            ))}
          </select>
        </label>

        <div className="md:col-span-3">
          <span className="text-xs font-semibold text-ink-muted block mb-1">
            {locale === 'id' ? 'Jumlah Anggota Tim' : 'Team Members'}
          </span>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-md border border-border-line bg-stone-bg">
            <Users className="w-4 h-4 text-pine" />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTeamSize((s) => Math.max(1, s - 1))}
                className="p-1 rounded border border-border-line bg-surface"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono font-bold text-sm">{teamSize} org</span>
              <button
                type="button"
                onClick={() => setTeamSize((s) => Math.min(24, s + 1))}
                className="p-1 rounded border border-border-line bg-surface"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="md:col-span-4">
          <span className="text-xs font-semibold text-ink-muted block mb-1">
            {locale === 'id' ? 'Antisipasi Medan & Cuaca' : 'Weather Assumption'}
          </span>
          <button
            type="button"
            onClick={() => setIsWetCondition((prev) => !prev)}
            className={`w-full px-3 py-2 rounded-md border text-xs font-bold flex items-center justify-between transition-colors ${
              isWetCondition
                ? 'bg-pine text-white border-pine'
                : 'bg-stone-bg text-ink border-border-line'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CloudRain className="w-4 h-4 text-amber-cta" />
              {isWetCondition
                ? locale === 'id'
                  ? 'Mode Musim Hujan / Angin Puncak (Aktif)'
                  : 'Wet / Windy Ridge Mode (Active)'
                : locale === 'id'
                  ? 'Mode Cuaca Cerah / Kemarau'
                  : 'Clear Dry-Season Mode'}
            </span>
            <span className="font-mono">{selectedMountain.elevationMasl} m ASL</span>
          </button>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Action bar to open/close catalog picker */}
          <div className="bg-surface border border-border-line rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-extrabold text-sm sm:text-base text-ink">
                {locale === 'id'
                  ? `Checklist Perlengkapan Tim (${planLines.length} baris)`
                  : `Team Gear Checklist (${planLines.length} lines)`}
              </h2>
              <p className="text-xs text-ink-muted">
                {locale === 'id'
                  ? 'Centang alat yang dibutuhkan atau tambah peralatan lain dari katalog.'
                  : 'Check required gear or add extra equipment freely from the catalog.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetRecommendations}
                title={locale === 'id' ? 'Pulihkan item rekomendasi default' : 'Restore default recommendations'}
                className="px-2.5 py-2 rounded-md border border-border-line bg-stone-bg hover:border-pine text-ink text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-pine" />
                <span className="hidden sm:inline">
                  {locale === 'id' ? 'Reset Rekomendasi' : 'Reset Defaults'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPickerOpen((prev) => !prev)}
                className={`px-3.5 py-2 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  pickerOpen
                    ? 'bg-pine text-white'
                    : 'bg-amber-cta hover:bg-amber-hover text-white'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>
                  {pickerOpen
                    ? locale === 'id'
                      ? 'Tutup Pemilih Alat'
                      : 'Close Gear Picker'
                    : locale === 'id'
                      ? 'Tambah Peralatan Lain'
                      : 'Add Other Gear'}
                </span>
              </button>
            </div>
          </div>

          {pickerOpen && (
            <TripGearPicker
              catalog={catalog}
              categories={categories}
              planLines={planLines}
              loading={catalogLoading}
              onAddProduct={handleAddCustomProduct}
              onChangeQty={(productId, delta) => updateLineQty(productId, delta, true)}
              onClose={() => setPickerOpen(false)}
            />
          )}

          <div className="bg-surface border border-border-line rounded-md divide-y divide-border-line">
            {planLines.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-ink-muted">
                  {locale === 'id'
                    ? 'Daftar rencana masih kosong. Klik "+ Tambah Peralatan Lain" atau pulihkan rekomendasi.'
                    : 'Your plan list is empty. Click "+ Add Other Gear" or restore defaults.'}
                </p>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="px-4 py-2 rounded-md bg-amber-cta hover:bg-amber-hover text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{locale === 'id' ? 'Tambah Peralatan Lain' : 'Add Other Gear'}</span>
                </button>
              </div>
            ) : (
              planLines.map((line) => {
                const isRent = line.transactionType === 'sewa'
                const lineCost = isRent
                  ? line.unitPrice * line.recommendedQty * totals.durationDays
                  : line.unitPrice * line.recommendedQty

                return (
                  <div
                    key={line.productId}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={line.availableStock <= 0}
                        onClick={() => toggleLine(line.productId)}
                        className="mt-1 text-pine disabled:opacity-40"
                        aria-label={line.selected ? 'Batalkan pilihan' : 'Pilih alat'}
                      >
                        {line.selected ? (
                          <CheckSquare className="w-5 h-5" />
                        ) : (
                          <Square className="w-5 h-5 text-ink-muted" />
                        )}
                      </button>

                      <div className="w-16 aspect-[4/3] rounded border border-border-line bg-stone-bg overflow-hidden shrink-0">
                        <img
                          src={resolveGearImageUrl(line.primaryImageUrl)}
                          alt={line.name}
                          loading="lazy"
                          onError={applyGearImageFallback}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isRent ? 'bg-rent-bg text-rent-fg' : 'bg-buy-bg text-buy-fg'
                            }`}
                          >
                            {isRent ? t.badgeRent : t.badgeBuy}
                          </span>
                          {line.isCustom && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-pine-soft text-pine border border-pine/20">
                              {locale === 'id' ? 'Tambahan' : 'Custom'}
                            </span>
                          )}
                          <span className="font-bold text-sm text-ink">{line.name}</span>
                          <span className="font-mono text-xs text-ink-muted">({line.sku})</span>
                        </div>
                        <p className="text-xs text-ink-muted">
                          {locale === 'id' ? line.reasonId : line.reasonEn}
                        </p>
                        <p className="font-mono text-[11px] text-pine">
                          {t.stockLabel}: {line.availableStock} • {formatRupiah(line.unitPrice)}
                          {isRent ? t.perDay : t.perUnit}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-8 sm:pl-0 shrink-0">
                      <div className="flex items-center border border-border-line rounded bg-stone-bg">
                        <button
                          type="button"
                          onClick={() => updateLineQty(line.productId, -1)}
                          className="p-1.5 hover:bg-surface"
                          aria-label="Kurangi kuantitas"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-bold">{line.recommendedQty}</span>
                        <button
                          type="button"
                          disabled={line.recommendedQty >= line.availableStock}
                          onClick={() => updateLineQty(line.productId, 1)}
                          className="p-1.5 hover:bg-surface disabled:opacity-40"
                          aria-label="Tambah kuantitas"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono text-xs sm:text-sm font-bold text-ink w-24 text-right">
                        {formatRupiah(lineCost)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeLine(line.productId)}
                        title={locale === 'id' ? 'Hapus dari rencana pendakian' : 'Remove from trip plan'}
                        aria-label="Hapus item"
                        className="p-1.5 rounded border border-border-line text-ink-muted hover:text-red-700 hover:border-red-300 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}

            {!pickerOpen && planLines.length > 0 && (
              <div className="p-3 bg-stone-bg/70 flex justify-center">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="px-4 py-2 rounded-md border border-pine text-pine hover:bg-pine-soft text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {locale === 'id'
                      ? 'Tambah Peralatan Lain dari Katalog'
                      : 'Add More Gear from Catalog'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-surface border border-border-line rounded-md p-4 pb-5 space-y-4 lg:sticky lg:top-20 relative z-30 mb-24 lg:mb-16">
          <h2 className="font-extrabold text-base text-ink border-b border-border-line pb-2.5">
            {locale === 'id' ? 'Ringkasan Logistik Tim' : 'Team Logistics Summary'}
          </h2>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">{locale === 'id' ? 'Tujuan & Elevasi' : 'Target & Altitude'}</span>
              <span className="font-mono font-semibold text-ink">
                {selectedMountain.name} ({selectedMountain.elevationMasl}m)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.durationBadge}</span>
              <span className="font-mono font-semibold text-ink">
                {totals.durationDays} {t.daysUnit} • {teamSize} org
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.rentSubtotalLabel}</span>
              <span className="font-mono font-semibold">{formatRupiah(summary.rentTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.buySubtotalLabel}</span>
              <span className="font-mono font-semibold">{formatRupiah(summary.buyTotal)}</span>
            </div>
            <div className="pt-2 border-t border-border-line flex justify-between text-sm font-bold text-ink">
              <span>{t.grandTotalLabel}</span>
              <span className="font-mono text-pine">{formatRupiah(summary.grandTotal)}</span>
            </div>
            <div className="p-2.5 rounded bg-pine-soft border border-pine/20 flex justify-between items-center">
              <span className="text-xs font-semibold text-pine">
                {locale === 'id' ? 'Patungan per Orang' : 'Est. Share / Person'}
              </span>
              <span className="font-mono font-bold text-sm text-pine">{formatRupiah(summary.perPerson)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={summary.count === 0}
            onClick={addSelectedToCart}
            className="relative z-40 w-full py-3 px-4 rounded-md bg-amber-cta hover:bg-amber-hover disabled:bg-border-line text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:hover:translate-y-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>
              {locale === 'id'
                ? `Masukkan ${summary.count} Item ke Keranjang`
                : `Add ${summary.count} Selected Items to Cart`}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

interface TripPlannerPageProps {
  mountains: Mountain[]
  categories: Category[]
}
