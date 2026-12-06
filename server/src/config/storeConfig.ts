import path from 'node:path'
import { fileURLToPath } from 'node:url'
import 'dotenv/config'

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

export const storeConfig = {
  storeName: 'Lameira Adventure',
  tagline: 'Outdoor Gear Rental & Expedition Platform',
  whatsappNumber: '6285802835372',
  whatsappDisplay: '+62 858-0283-5372',
  address: 'Jl. Kusbini No.60, Klitren, Kota Yogyakarta, DIY',
  operatingHours: '09.00 – 20.00 WIB',
  timezone: 'Asia/Jakarta',
  bookingCodePrefix: 'LMR',
  bookingSequenceStart: 101,

  server: {
    port: Number(process.env.PORT ?? 4000),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    publicBaseUrl: process.env.PUBLIC_BASE_URL ?? '',
    clientDistDir: path.resolve(serverRoot, '..', 'client', 'dist'),
  },

  database: {
    url: process.env.DATABASE_URL ?? '',
    embeddedDataDir: path.resolve(serverRoot, '.data', 'pglite'),
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET ?? 'lameira-dev-secret-change-me',
    jwtExpiresIn: '7d',
    bcryptRounds: 10,
  },

  media: {
    uploadRootDir: path.resolve(serverRoot, 'uploads'),
    gearSubDir: 'gear',
    publicPathPrefix: '/uploads',
    maxFileSizeBytes: 4 * 1024 * 1024,
    maxFilesPerUpload: 6,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    outputWidth: 800,
    outputHeight: 600,
    webpQuality: 82,
  },

  rental: {
    defaultCleaningBufferHours: 12,
    hoursPerRentalDay: 24,
  },

  weather: {
    forecastUrl: 'https://api.open-meteo.com/v1/forecast',
    maxForecastDays: 7,
    cacheTtlMs: 10 * 60 * 1000,
    requestTimeoutMs: 8000,
  },
} as const
