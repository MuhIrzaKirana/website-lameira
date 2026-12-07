import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Check, Crop, Minus, Move, Plus, RotateCcw, X } from 'lucide-react'

const OUTPUT_WIDTH = 1200
const OUTPUT_HEIGHT = 900

export function ImageCropEditor({ file, onSave, onCancel }: ImageCropEditorProps) {
  const frameRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [imageSize, setImageSize] = useState<ImageSize | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => setImageSize({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => setError('Foto tidak dapat dibaca. Pilih file gambar lain.')
    image.src = url
    setSourceUrl(url)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setError(null)

    return () => URL.revokeObjectURL(url)
  }, [file])

  const updateZoom = (value: number) => {
    setZoom(Math.min(3, Math.max(1, Number(value.toFixed(2)))))
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!imageSize || saving) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offset,
    }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const frame = frameRef.current
    if (!drag || !frame || drag.pointerId !== event.pointerId) return
    const rect = frame.getBoundingClientRect()
    const nextX = drag.startOffset.x - ((event.clientX - drag.startX) / rect.width) * 2
    const nextY = drag.startOffset.y - ((event.clientY - drag.startY) / rect.height) * 2
    setOffset({ x: clamp(nextX, -1, 1), y: clamp(nextY, -1, 1) })
  }

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleSave = async () => {
    if (!sourceUrl || !imageSize) return
    setSaving(true)
    setError(null)
    try {
      const cropped = await createCroppedFile(file, sourceUrl, imageSize, zoom, offset)
      onSave(cropped)
    } catch {
      setError('Gagal menerapkan potongan foto. Silakan coba lagi.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] bg-ink/70 p-4 flex items-center justify-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-y-auto bg-surface rounded-lg border border-border-line shadow-2xl">
        <div className="flex items-center justify-between gap-3 p-4 border-b border-border-line">
          <div>
            <h3 className="font-extrabold text-base text-ink flex items-center gap-2">
              <Crop className="w-4 h-4 text-amber-cta" />
              Edit Potongan & Zoom Foto
            </h3>
            <p className="text-xs text-ink-muted mt-0.5 truncate max-w-[28rem]">{file.name}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="p-1.5 rounded border border-border-line text-ink-muted hover:text-ink hover:bg-stone-bg disabled:opacity-50"
            aria-label="Tutup editor foto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            className="relative aspect-[4/3] overflow-hidden rounded-md bg-white touch-none select-none cursor-grab active:cursor-grabbing"
          >
            {sourceUrl ? (
              <img
                src={sourceUrl}
                alt="Pratinjau potongan foto"
                draggable={false}
                className="absolute max-w-none pointer-events-none"
                style={getPreviewStyle(imageSize, zoom, offset)}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-white">Memuat foto...</div>
            )}
            <div className="absolute inset-0 border-2 border-white/80 pointer-events-none" />
            <div className="absolute inset-x-0 top-1/2 border-t border-white/30 pointer-events-none" />
            <div className="absolute inset-y-0 left-1/2 border-l border-white/30 pointer-events-none" />
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-ink/70 text-white text-[11px] font-semibold inline-flex items-center gap-1 pointer-events-none">
              <Move className="w-3 h-3" /> Seret foto untuk menggeser
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto_auto] items-center gap-3">
            <span className="text-xs font-bold text-ink inline-flex items-center gap-1.5">
              <Crop className="w-3.5 h-3.5 text-pine" /> Crop 4:3
            </span>
            <div className="flex items-center gap-2">
              <Minus className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => updateZoom(Number(event.target.value))}
                className="w-full accent-pine"
                aria-label="Zoom foto"
              />
              <Plus className="w-3.5 h-3.5 text-ink-muted shrink-0" />
            </div>
            <span className="font-mono text-xs font-bold text-ink text-right min-w-12">{zoom.toFixed(2)}×</span>
            <button
              type="button"
              onClick={() => {
                setZoom(1)
                setOffset({ x: 0, y: 0 })
              }}
              className="px-2.5 py-1.5 rounded border border-border-line text-ink-muted hover:text-ink hover:bg-stone-bg text-xs font-semibold inline-flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-line">
            <p className="text-[11px] text-ink-muted">Zoom 1× menampilkan foto utuh. Zoom lebih besar untuk crop; hasil tetap JPG 4:3 lalu diproses ke WEBP katalog.</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={saving}
                className="px-3.5 py-2 rounded-md border border-border-line text-ink hover:bg-stone-bg disabled:opacity-50 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !imageSize}
                className="px-3.5 py-2 rounded-md bg-amber-cta hover:bg-amber-hover disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                {saving ? 'Menerapkan...' : 'Simpan Potongan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

async function createCroppedFile(
  sourceFile: File,
  sourceUrl: string,
  imageSize: ImageSize,
  zoom: number,
  offset: { x: number; y: number },
) {
  const image = new Image()
  image.src = sourceUrl
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_WIDTH
  canvas.height = OUTPUT_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas tidak tersedia')
  const fitScale = Math.min(OUTPUT_WIDTH / imageSize.width, OUTPUT_HEIGHT / imageSize.height)
  const drawWidth = imageSize.width * fitScale * zoom
  const drawHeight = imageSize.height * fitScale * zoom
  const maxMoveX = Math.max(0, drawWidth - OUTPUT_WIDTH)
  const maxMoveY = Math.max(0, drawHeight - OUTPUT_HEIGHT)
  const drawX = (OUTPUT_WIDTH - drawWidth) / 2 - offset.x * (maxMoveX / 2)
  const drawY = (OUTPUT_HEIGHT - drawHeight) / 2 - offset.y * (maxMoveY / 2)

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT)
  context.drawImage(image, drawX, drawY, drawWidth, drawHeight)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('Gagal membuat gambar'))), 'image/jpeg', 0.92)
  })
  const baseName = sourceFile.name.replace(/\.[^/.]+$/, '') || 'foto-katalog'
  return new File([blob], `${baseName}-crop.jpg`, { type: 'image/jpeg', lastModified: Date.now() })
}

function getPreviewStyle(imageSize: ImageSize | null, zoom: number, offset: { x: number; y: number }) {
  if (!imageSize) return undefined
  const frameAspect = 4 / 3
  const imageAspect = imageSize.width / imageSize.height
  const baseWidth = imageAspect >= frameAspect ? 100 : imageAspect / frameAspect * 100
  const baseHeight = imageAspect >= frameAspect ? frameAspect / imageAspect * 100 : 100
  const width = baseWidth * zoom
  const height = baseHeight * zoom
  const shiftX = offset.x * Math.max(0, (width - 100) / 2)
  const shiftY = offset.y * Math.max(0, (height - 100) / 2)
  return {
    width: `${width}%`,
    height: `${height}%`,
    left: `calc(50% - ${shiftX}%)`,
    top: `calc(50% - ${shiftY}%)`,
    transform: 'translate(-50%, -50%)',
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

interface ImageCropEditorProps {
  file: File
  onSave: (file: File) => void
  onCancel: () => void
}

interface ImageSize {
  width: number
  height: number
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  startOffset: { x: number; y: number }
}
