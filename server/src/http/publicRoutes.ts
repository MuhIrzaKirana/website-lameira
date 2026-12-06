import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { authApi } from '../auth/authApi.js'
import { optionalAuth, requireAuth } from '../auth/authMiddleware.js'
import { contentApi } from '../content/contentApi.js'
import { gearApi } from '../gear/gearApi.js'
import { gearRegistry } from '../gear/gearRegistry.js'
import { notFound } from '../lib/httpError.js'
import { rentalApi } from '../rental/rentalApi.js'
import { weatherApi } from '../weather/weatherApi.js'
import { storeConfig } from '../config/storeConfig.js'
import { settingsApi } from '../config/settingsApi.js'

export const publicRoutes = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan autentikasi. Coba lagi beberapa menit.' },
})

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak permintaan booking. Coba lagi beberapa menit.' },
})

publicRoutes.get('/health', (_req, res) => {
  res.json({ ok: true, brand: storeConfig.storeName, time: new Date().toISOString() })
})

publicRoutes.get('/settings', async (_req, res) => {
  res.json(await settingsApi.get())
})

publicRoutes.get('/categories', async (_req, res) => {
  res.json(await gearRegistry.categories())
})

publicRoutes.get('/gear', async (req, res) => {
  const query = gearRegistry.parseQuery(req.query as Record<string, unknown>)
  res.json(await gearApi.list({ ...query, includeInactive: false }))
})

publicRoutes.get('/gear/:id', async (req, res) => {
  const detail = await gearApi.detail(req.params.id, {
    pickupAt: typeof req.query.pickupAt === 'string' ? req.query.pickupAt : undefined,
    returnAt: typeof req.query.returnAt === 'string' ? req.query.returnAt : undefined,
  })
  if (!detail.isActive) throw notFound('Alat tidak ditemukan')
  res.json(detail)
})

publicRoutes.post('/bookings', bookingLimiter, optionalAuth, async (req, res) => {
  const result = await rentalApi.createBooking(req.body, req.auth?.sub ?? null)
  res.status(201).json(result)
})

publicRoutes.get('/weather/scan', async (req, res) => {
  res.json(await weatherApi.scan(req.query as Record<string, unknown>))
})

publicRoutes.get('/mountains', async (_req, res) => {
  res.json(await contentApi.mountains())
})

publicRoutes.get('/trips', async (_req, res) => {
  res.json(await contentApi.trips())
})

publicRoutes.get('/faqs', async (_req, res) => {
  res.json(await contentApi.faqs())
})

// --- Auth (FR-06) ---
publicRoutes.post('/auth/register', authLimiter, async (req, res) => {
  res.status(201).json(await authApi.register(req.body))
})

publicRoutes.post('/auth/login', authLimiter, async (req, res) => {
  res.json(await authApi.login(req.body))
})

publicRoutes.get('/auth/me', requireAuth, async (req, res) => {
  const user = await authApi.findById(req.auth!.sub)
  if (!user) throw notFound('Akun tidak ditemukan')
  res.json(user)
})

publicRoutes.get('/me/rentals', requireAuth, async (req, res) => {
  res.json(await rentalApi.listForUser(req.auth!.sub, req.auth!.wa))
})
