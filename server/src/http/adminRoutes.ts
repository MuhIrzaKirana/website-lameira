import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import multer from 'multer'
import { z } from 'zod'
import { requireAdmin } from '../auth/authMiddleware.js'
import { settingsApi } from '../config/settingsApi.js'
import { storeConfig } from '../config/storeConfig.js'
import { gearApi } from '../gear/gearApi.js'
import { gearRegistry } from '../gear/gearRegistry.js'
import { badRequest } from '../lib/httpError.js'
import { parseWith } from '../lib/validate.js'
import { mediaApi } from '../media/mediaApi.js'
import { rentalApi } from '../rental/rentalApi.js'

const { media } = storeConfig

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: media.maxFileSizeBytes, files: media.maxFilesPerUpload },
  fileFilter: (_req, file, done) => {
    if ((media.allowedMimeTypes as readonly string[]).includes(file.mimetype)) return done(null, true)
    done(badRequest(`Format ${file.originalname} tidak didukung. Gunakan JPG, PNG, atau WEBP.`))
  },
})

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak unggahan. Coba lagi beberapa menit.' },
})

export const adminRoutes = Router()
adminRoutes.use(requireAdmin)

// --- Master peralatan (FR-12) ---
adminRoutes.get('/gear', async (req, res) => {
  const query = gearRegistry.parseQuery(req.query as Record<string, unknown>)
  res.json(await gearApi.list({ ...query, includeInactive: true }))
})

adminRoutes.get('/gear/:id', async (req, res) => {
  res.json(await gearApi.detail(req.params.id))
})

adminRoutes.post('/gear', async (req, res) => {
  res.status(201).json(await gearApi.create(gearRegistry.parseInput(req.body)))
})

adminRoutes.put('/gear/:id', async (req, res) => {
  res.json(await gearApi.update(req.params.id, gearRegistry.parsePartialInput(req.body)))
})

adminRoutes.delete('/gear/:id', async (req, res) => {
  await gearApi.remove(req.params.id)
  res.status(204).end()
})

// --- Tempat Pasang Foto Peralatan / Media Studio (FR-13) ---
adminRoutes.post(
  '/gear/:id/photos',
  uploadLimiter,
  upload.fields([
    { name: 'photos', maxCount: media.maxFilesPerUpload },
    { name: 'photos[]', maxCount: media.maxFilesPerUpload },
  ]),
  async (req, res) => {
    const grouped = (req.files ?? {}) as Record<string, Express.Multer.File[]>
    const files = [...(grouped.photos ?? []), ...(grouped['photos[]'] ?? [])]
    const isPrimary = ['true', '1', 'on'].includes(String(req.body?.isPrimary ?? ''))
    const altText = typeof req.body?.altText === 'string' ? req.body.altText.trim().slice(0, 160) : undefined
    res.status(201).json(await mediaApi.upload(req.params.id as string, files, { altText, isPrimary }))
  },
)

adminRoutes.patch('/gear/:id/photos/order', async (req, res) => {
  const { imageIds } = parseWith(z.object({ imageIds: z.array(z.string().uuid()).max(200) }), req.body)
  res.json(await mediaApi.reorder(req.params.id, imageIds))
})

adminRoutes.patch('/gear/:id/photos/:imageId/primary', async (req, res) => {
  res.json(await mediaApi.setPrimary(req.params.id, req.params.imageId))
})

adminRoutes.delete('/gear/photos/:imageId', async (req, res) => {
  res.json(await mediaApi.remove(req.params.imageId))
})

// --- Siklus sewa & jaminan (FR-14) ---
adminRoutes.get('/rentals', async (req, res) => {
  res.json(
    await rentalApi.list({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      search: typeof req.query.search === 'string' ? req.query.search.trim() : undefined,
    }),
  )
})

adminRoutes.get('/rental-stats', async (_req, res) => {
  res.json(await rentalApi.adminStats())
})

adminRoutes.get('/rentals/:id', async (req, res) => {
  res.json(await rentalApi.get(req.params.id))
})

adminRoutes.delete('/rentals/:id', async (req, res) => {
  await rentalApi.deleteCancelled(req.params.id)
  res.status(204).end()
})

adminRoutes.patch('/rentals/:id/status', async (req, res) => {
  res.json(await rentalApi.updateStatus(req.params.id, req.body))
})

adminRoutes.post('/rentals/:id/items', async (req, res) => {
  res.json(await rentalApi.addItems(req.params.id, req.body))
})

adminRoutes.post('/rentals/:id/exchange-item', async (req, res) => {
  res.json(await rentalApi.exchangeItem(req.params.id, req.body))
})

// --- Pengaturan Lokasi Basecamp & Aturan Denda ---
adminRoutes.put('/settings', async (req, res) => {
  res.json(await settingsApi.update(req.body))
})

adminRoutes.get('/settings/geocode', async (req, res) => {
  res.json(await settingsApi.searchPlaces(req.query))
})

adminRoutes.get('/settings/reverse-geocode', async (req, res) => {
  res.json(await settingsApi.reverseGeocode(req.query))
})
