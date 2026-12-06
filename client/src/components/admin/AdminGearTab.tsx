import { useEffect, useState, type FormEvent } from 'react'
import { Check, Plus, Save, Search, Trash2 } from 'lucide-react'
import { gearApi } from '../../gear/gearApi'
import { applyGearImageFallback, formatRupiah, resolveGearImageUrl } from '../../lib/format'
import { MediaStudioPanel } from './MediaStudioPanel'
import type { Category, GearDetail, GearInput, GearSummary } from '../../interface'

const EMPTY_FORM: GearInput = {
  categoryId: 1,
  sku: '',
  name: '',
  transactionType: 'sewa',
  price: 15000,
  totalStock: 10,
  cleaningBufferHours: 12,
  shortSpec: '',
  description: '',
  includedItems: '',
  replacementCost: 0,
  isFeatured: false,
  isActive: true,
}

export function AdminGearTab({ categories, onCatalogMutated }: AdminGearTabProps) {
  const [list, setList] = useState<GearSummary[]>([])
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<GearDetail | null>(null)
  const [form, setForm] = useState<GearInput>({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? 1 })
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const loadList = async () => {
    const rows = await gearApi.adminList({
      search: search.trim() || undefined,
      category: catFilter || undefined,
    })
    setList(rows)
    if (!selectedId && rows.length > 0) selectProduct(rows[0].id)
  }

  useEffect(() => {
    loadList().catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, catFilter])

  const selectProduct = async (id: string) => {
    setSelectedId(id)
    setStatusMsg(null)
    try {
      const d = await gearApi.adminDetail(id)
      setDetail(d)
      setForm({
        categoryId: d.categoryId,
        sku: d.sku,
        name: d.name,
        transactionType: d.transactionType,
        price: d.price,
        totalStock: d.totalStock,
        cleaningBufferHours: d.cleaningBufferHours,
        shortSpec: d.shortSpec,
        description: d.description ?? '',
        includedItems: d.includedItems ?? '',
        replacementCost: d.replacementCost,
        isFeatured: d.isFeatured,
        isActive: d.isActive,
      })
    } catch (err) {
      setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal memuat detail alat' })
    }
  }

  const startCreateNew = () => {
    setSelectedId(null)
    setDetail(null)
    setStatusMsg(null)
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? 1 })
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setStatusMsg(null)
    try {
      const saved = selectedId ? await gearApi.update(selectedId, form) : await gearApi.create(form)
      setSelectedId(saved.id)
      setDetail(saved)
      await loadList()
      onCatalogMutated()
      setStatusMsg({
        kind: 'ok',
        text: selectedId ? 'Perubahan data peralatan disimpan.' : 'Peralatan baru berhasil ditambahkan! Silakan pasang foto di bawah.',
      })
    } catch (err) {
      setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal menyimpan data alat' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteProduct = async () => {
    if (!selectedId || !detail) return
    if (!window.confirm(`Hapus permanen "${detail.name}" beserta seluruh fotonya?`)) return
    setSaving(true)
    setStatusMsg(null)
    try {
      await gearApi.remove(selectedId)
      setSelectedId(null)
      setDetail(null)
      setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? 1 })
      await loadList()
      onCatalogMutated()
      setStatusMsg({ kind: 'ok', text: 'Alat berhasil dihapus.' })
    } catch (err) {
      setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal menghapus alat' })
    } finally {
      setSaving(false)
    }
  }

  const refreshDetailAndList = async () => {
    if (selectedId) {
      const d = await gearApi.adminDetail(selectedId)
      setDetail(d)
    }
    await loadList()
    onCatalogMutated()
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left list */}
      <div className="lg:col-span-5 bg-surface border border-border-line rounded-md overflow-hidden">
        <div className="p-3.5 bg-stone-bg border-b border-border-line space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-sm text-ink">Inventaris Master ({list.length})</h2>
            <button
              type="button"
              onClick={startCreateNew}
              className="px-3 py-1.5 rounded-md bg-amber-cta hover:bg-amber-hover text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Alat Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama / SKU..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded border border-border-line bg-surface text-xs"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-border-line bg-surface text-xs"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.nameId}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-h-[680px] overflow-y-auto divide-y divide-border-line">
          {list.map((item) => {
            const active = item.id === selectedId
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectProduct(item.id)}
                className={`w-full text-left p-3 flex items-center gap-3 hover:bg-stone-bg/80 ${
                  active ? 'bg-pine-soft/70 border-l-4 border-l-pine' : ''
                }`}
              >
                <div className="w-16 aspect-[4/3] rounded border border-border-line bg-stone-bg overflow-hidden shrink-0">
                  <img
                    src={resolveGearImageUrl(item.primaryImageUrl)}
                    alt={item.name}
                    onError={applyGearImageFallback}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        item.transactionType === 'sewa' ? 'bg-rent-bg text-rent-fg' : 'bg-buy-bg text-buy-fg'
                      }`}
                    >
                      {item.transactionType.toUpperCase()}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">{item.sku}</span>
                    {!item.isActive && (
                      <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                        NONAKTIF
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-xs sm:text-sm text-ink truncate">{item.name}</p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {formatRupiah(item.price)} • Stok: {item.availableStock}/{item.totalStock}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Right editor + Media Studio */}
      <div className="lg:col-span-7 space-y-6">
        <form onSubmit={handleSave} className="bg-surface border border-border-line rounded-md p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-line">
            <div>
              <h2 className="font-extrabold text-base text-ink">
                {selectedId ? `Edit Master Alat: ${detail?.name ?? ''}` : 'Tambah Master Peralatan Baru'}
              </h2>
              <p className="text-xs text-ink-muted">
                Kelola harga sewa/beli, stok total fisik, jeda cuci, dan rincian isi paket.
              </p>
            </div>
            {selectedId && (
              <button
                type="button"
                onClick={handleDeleteProduct}
                className="px-2.5 py-1.5 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          {statusMsg && (
            <div
              className={`p-3 rounded-md text-xs font-medium border flex items-center gap-2 ${
                statusMsg.kind === 'ok'
                  ? 'bg-rent-bg text-rent-fg border-green-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {statusMsg.kind === 'ok' && <Check className="w-4 h-4 shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-7 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Nama Peralatan *</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Tenda Dome 4 Orang"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm"
              />
            </label>

            <label className="sm:col-span-5 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Kode SKU *</span>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="TND-DOME4"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-sm"
              />
            </label>

            <label className="sm:col-span-5 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Kategori (8 Kategori) *</span>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameId} ({c.nameEn})
                  </option>
                ))}
              </select>
            </label>

            <label className="sm:col-span-3 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Tipe Transaksi *</span>
              <select
                value={form.transactionType}
                onChange={(e) => setForm({ ...form, transactionType: e.target.value as 'sewa' | 'beli' })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm font-bold"
              >
                <option value="sewa">Sewa (/24 jam)</option>
                <option value="beli">Beli (Satuan)</option>
              </select>
            </label>

            <label className="sm:col-span-4 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">
                {form.transactionType === 'sewa' ? 'Tarif Sewa / Hari (Rp) *' : 'Harga Jual Satuan (Rp) *'}
              </span>
              <input
                type="number"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-sm"
              />
            </label>

            <label className="sm:col-span-4 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Total Stok Fisik *</span>
              <input
                type="number"
                min="0"
                required
                value={form.totalStock}
                onChange={(e) => setForm({ ...form, totalStock: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-sm"
              />
            </label>

            <label className="sm:col-span-4 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Cleaning Buffer (Jam) *</span>
              <input
                type="number"
                min="0"
                required
                value={form.cleaningBufferHours}
                onChange={(e) => setForm({ ...form, cleaningBufferHours: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-sm"
              />
            </label>

            <label className="sm:col-span-4 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Nilai Ganti Rugi (Rp)</span>
              <input
                type="number"
                min="0"
                value={form.replacementCost ?? 0}
                onChange={(e) => setForm({ ...form, replacementCost: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg font-mono text-sm"
              />
            </label>

            <label className="sm:col-span-12 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Spesifikasi Singkat (1 Baris) *</span>
              <input
                type="text"
                required
                value={form.shortSpec}
                onChange={(e) => setForm({ ...form, shortSpec: e.target.value })}
                placeholder="Double layer, frame alloy, waterproof 3000 mm"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm"
              />
            </label>

            <label className="sm:col-span-12 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">
                Daftar Kelengkapan Paket (pisahkan dengan koma)
              </span>
              <input
                type="text"
                value={form.includedItems ?? ''}
                onChange={(e) => setForm({ ...form, includedItems: e.target.value })}
                placeholder="1x Inner Tent, 1x Flysheet, 3x Frame Alloy, 14x Pasak"
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm"
              />
            </label>

            <label className="sm:col-span-12 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Deskripsi Lengkap</span>
              <textarea
                rows={2}
                value={form.description ?? ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-stone-bg text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-line">
            <div className="flex items-center gap-4 text-xs font-semibold text-ink">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(form.isActive)}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                <span>Tampilkan Aktif di Katalog</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(form.isFeatured)}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                <span>Produk Unggulan Beranda</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-md bg-pine hover:bg-pine-dark text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4 text-amber-cta" />
              <span>{saving ? 'Menyimpan...' : selectedId ? 'Simpan Perubahan' : 'Buat Peralatan'}</span>
            </button>
          </div>
        </form>

        {selectedId && detail && (
          <MediaStudioPanel
            productId={selectedId}
            productName={detail.name}
            images={detail.images}
            onImagesChange={refreshDetailAndList}
          />
        )}
      </div>
    </div>
  )
}

interface AdminGearTabProps {
  categories: Category[]
  onCatalogMutated: () => void
}
