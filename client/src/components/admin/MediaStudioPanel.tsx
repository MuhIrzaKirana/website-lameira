import { useEffect, useRef, useState, type DragEvent } from 'react'
import { ArrowLeft, ArrowRight, Crop, ImagePlus, Star, Trash2, Upload, X } from 'lucide-react'
import { storeConfig } from '../../config/storeConfig'
import { applyGearImageFallback, resolveGearImageUrl } from '../../lib/format'
import { mediaApi } from '../../media/mediaApi'
import type { GearImage } from '../../interface'
import { ImageCropEditor } from './ImageCropEditor'

export function MediaStudioPanel({ productId, productName, images, onImagesChange }: MediaStudioProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [queued, setQueued] = useState<QueuedPreview[]>([])
  const [altText, setAltText] = useState('')
  const [makePrimary, setMakePrimary] = useState(images.length === 0)
  const [dragActive, setDragActive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)

  const seededOnly = images.length > 0 && images.every((image) => image.storageKey.startsWith('seed-external-'))

  useEffect(() => {
    setMakePrimary(images.length === 0 || seededOnly)
  }, [productId, images.length, seededOnly])

  useEffect(() => {
    return () => {
      queued.forEach((q) => URL.revokeObjectURL(q.previewUrl))
    }
    // Cleanup object URLs on unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const appendFiles = (incoming: FileList | File[]) => {
    setFeedback(null)
    const list = Array.from(incoming)
    const combined = [...queued.map((q) => q.file), ...list].slice(0, storeConfig.media.maxFilesPerUpload)
    const validationError = mediaApi.validateFiles(combined)
    if (validationError) {
      setFeedback({ kind: 'err', text: validationError })
      return
    }
    queued.forEach((q) => URL.revokeObjectURL(q.previewUrl))
    setQueued(combined.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })))
  }

  const removeQueued = (idx: number) => {
    setQueued((prev) => {
      const target = prev[idx]
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, i) => i !== idx)
    })
  }

  const saveEditedFile = (file: File) => {
    if (editingIndex === null) return
    setQueued((prev) => {
      const target = prev[editingIndex]
      if (!target) return prev
      URL.revokeObjectURL(target.previewUrl)
      return prev.map((item, index) =>
        index === editingIndex ? { file, previewUrl: URL.createObjectURL(file), edited: true } : item,
      )
    })
    setEditingIndex(null)
    setFeedback({ kind: 'ok', text: 'Potongan dan zoom foto sudah diterapkan ke antrean upload.' })
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files?.length) appendFiles(e.dataTransfer.files)
  }

  const handleUpload = async () => {
    if (queued.length === 0) return
    setBusy(true)
    setFeedback(null)
    try {
      await mediaApi.uploadPhotos(
        productId,
        queued.map((q) => q.file),
        { altText: altText.trim() || productName, isPrimary: makePrimary },
      )
      queued.forEach((q) => URL.revokeObjectURL(q.previewUrl))
      setQueued([])
      setAltText('')
      await onImagesChange()
      setFeedback({
        kind: 'ok',
        text: 'Foto berhasil dipotong ke rasio 4:3 (800×600 px) & dikompresi ke .webp!',
      })
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal mengunggah foto' })
    } finally {
      setBusy(false)
    }
  }

  const handleSetPrimary = async (imageId: string) => {
    setBusy(true)
    setFeedback(null)
    try {
      await mediaApi.setPrimary(productId, imageId)
      await onImagesChange()
      setFeedback({ kind: 'ok', text: 'Foto sampul utama katalog diperbarui.' })
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal mengubah sampul' })
    } finally {
      setBusy(false)
    }
  }

  const handleMove = async (index: number, direction: -1 | 1) => {
    const swapIdx = index + direction
    if (swapIdx < 0 || swapIdx >= images.length) return
    const ordered = images.map((i) => i.id)
    const [moved] = ordered.splice(index, 1)
    ordered.splice(swapIdx, 0, moved)

    setBusy(true)
    setFeedback(null)
    try {
      await mediaApi.reorder(productId, ordered)
      await onImagesChange()
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal mengurutkan galeri' })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (imageId: string) => {
    setBusy(true)
    setFeedback(null)
    try {
      await mediaApi.remove(imageId)
      await onImagesChange()
      setFeedback({ kind: 'ok', text: 'Foto & file .webp di server berhasil dihapus.' })
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Gagal menghapus foto' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-surface border border-border-line rounded-md p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-line">
        <div>
          <h3 className="font-extrabold text-base text-ink flex items-center gap-2">
            <ImagePlus className="w-4 h-4 text-amber-cta" />
            <span>Tempat Pasang & Kelola Foto Alat (Media Studio)</span>
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Otomatis center-crop rasio standar katalog <span className="font-mono font-semibold">4:3 (800×600 px)</span>{' '}
            dan konversi <span className="font-mono font-semibold">.webp (q82)</span>.
          </p>
        </div>
        <span className="font-mono text-xs px-2.5 py-1 rounded bg-stone-bg border border-border-line text-ink">
          Maks {storeConfig.media.maxFilesPerUpload} file • ≤5 MB/foto
        </span>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-md text-xs font-medium border ${
            feedback.kind === 'ok'
              ? 'bg-rent-bg text-rent-fg border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Drag and drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-md p-6 text-center transition-colors ${
          dragActive ? 'border-amber-cta bg-amber-50/40' : 'border-border-line bg-stone-bg hover:border-pine'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) appendFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <Upload className="w-7 h-7 text-pine mx-auto mb-2" />
        <p className="text-sm font-bold text-ink">
          Tarik & lepas foto alat ke sini, atau klik untuk memilih file
        </p>
        <p className="text-xs text-ink-muted font-mono mt-1">
          Format JPG / PNG / WEBP • Maks 6 foto sekaligus • 5 MB per file
        </p>
      </div>

      {/* Pre-upload preview queue */}
      {queued.length > 0 && (
        <div className="space-y-3 p-3.5 rounded-md bg-stone-bg border border-border-line">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink">
              Pratinjau Sebelum Unggah ({queued.length}/{storeConfig.media.maxFilesPerUpload} foto — framing 4:3)
            </span>
            <button
              type="button"
              onClick={() => {
                queued.forEach((q) => URL.revokeObjectURL(q.previewUrl))
                setQueued([])
              }}
              className="text-xs font-semibold text-red-700 hover:underline"
            >
              Kosongkan Antrean
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {queued.map((q, idx) => (
              <div key={q.previewUrl} className="relative rounded-md border border-border-line bg-surface overflow-hidden">
                <div className="aspect-[4/3] overflow-hidden bg-stone-bg">
                  <img src={q.previewUrl} alt={q.file.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                  <span className="truncate text-ink font-medium">{q.file.name}</span>
                  <span className="font-mono text-ink-muted shrink-0">
                    {(q.file.size / 1024).toFixed(0)} KB
                  </span>
                </div>
                {makePrimary && idx === 0 && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-amber-cta text-white text-[10px] font-bold">
                    CALON SAMPUL
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setEditingIndex(idx)}
                  className="absolute bottom-11 left-1.5 px-2 py-1 rounded bg-pine text-white hover:bg-pine/90 text-[10px] font-bold inline-flex items-center gap-1"
                >
                  <Crop className="w-3 h-3" />
                  {q.edited ? 'Edit Lagi' : 'Edit Crop'}
                </button>
                <button
                  type="button"
                  onClick={() => removeQueued(idx)}
                  className="absolute top-1.5 right-1.5 p-1 rounded bg-ink/80 text-white hover:bg-red-600"
                  aria-label="Batal pilih"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-ink-muted">
            Klik <strong>Edit Crop</strong> pada foto untuk memotong framing 4:3, memperbesar, dan menggeser posisi foto sebelum dipasang.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2">
            <label className="sm:col-span-6 block">
              <span className="text-xs font-semibold text-ink-muted block mb-1">Alt Text / Keterangan Foto</span>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder={`Contoh: ${productName} tampak depan`}
                className="w-full px-3 py-2 rounded-md border border-border-line bg-surface text-xs"
              />
            </label>

            <label className="sm:col-span-3 flex items-center gap-2 py-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={makePrimary}
                onChange={(e) => setMakePrimary(e.target.checked)}
                className="rounded border-border-line"
              />
              <span>Jadikan Sampul Utama</span>
            </label>

            <button
              type="button"
              disabled={busy}
              onClick={handleUpload}
              className="sm:col-span-3 py-2 px-3 rounded-md bg-amber-cta hover:bg-amber-hover disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{busy ? 'Memproses...' : 'Pasang Foto'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Existing gallery */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
          Galeri Aktif di Server ({images.length} foto .webp)
        </h4>

        {images.length === 0 ? (
          <p className="text-xs text-ink-muted py-4 text-center border border-border-line rounded-md bg-stone-bg">
            Produk ini belum memiliki foto. Unggah foto pertama di atas.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {images.map((img, idx) => (
              <div
                key={img.id}
                className={`rounded-md border overflow-hidden bg-stone-bg flex flex-col justify-between ${
                  img.isPrimary ? 'border-amber-cta ring-1 ring-amber-cta' : 'border-border-line'
                }`}
              >
                <div className="relative aspect-[4/3] bg-surface overflow-hidden">
                  <img
                    src={resolveGearImageUrl(img.imageUrl)}
                    alt={img.altText ?? productName}
                    onError={applyGearImageFallback}
                    className="w-full h-full object-cover"
                  />
                  {img.isPrimary && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-cta text-white text-[10px] font-bold inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-white" />
                      SAMPUL UTAMA
                    </span>
                  )}
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-ink/75 text-white font-mono text-[10px]">
                    #{idx + 1} • 4:3 WEBP
                  </span>
                </div>

                <div className="p-2.5 flex items-center justify-between gap-1.5 bg-surface border-t border-border-line">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      title="Geser urutan ke kiri"
                      className="p-1.5 rounded border border-border-line bg-stone-bg disabled:opacity-40 hover:border-pine"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === images.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      title="Geser urutan ke kanan"
                      className="p-1.5 rounded border border-border-line bg-stone-bg disabled:opacity-40 hover:border-pine"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!img.isPrimary && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSetPrimary(img.id)}
                        className="px-2 py-1 rounded border border-pine text-pine hover:bg-pine-soft text-[11px] font-bold"
                      >
                        Set Sampul
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(img.id)}
                      title="Hapus foto & file fisik"
                      className="p-1.5 rounded border border-border-line text-red-700 hover:bg-red-50 hover:border-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editingIndex !== null && queued[editingIndex] && (
        <ImageCropEditor
          key={`${editingIndex}-${queued[editingIndex].previewUrl}`}
          file={queued[editingIndex].file}
          onSave={saveEditedFile}
          onCancel={() => setEditingIndex(null)}
        />
      )}
    </div>
  )
}

interface QueuedPreview {
  file: File
  previewUrl: string
  edited?: boolean
}

interface MediaStudioProps {
  productId: string
  productName: string
  images: GearImage[]
  onImagesChange: () => Promise<void>
}
