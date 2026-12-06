import fs from 'node:fs'
import path from 'node:path'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import helmet from 'helmet'
import multer from 'multer'
import { storeConfig } from './config/storeConfig.js'
import { adminRoutes } from './http/adminRoutes.js'
import { publicRoutes } from './http/publicRoutes.js'
import { HttpError } from './lib/httpError.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', true)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cors({ origin: storeConfig.server.corsOrigin === '*' ? true : storeConfig.server.corsOrigin.split(',') }))
  app.use(express.json({ limit: '1mb' }))

  app.use(
    storeConfig.media.publicPathPrefix,
    express.static(storeConfig.media.uploadRootDir, { maxAge: '30d', immutable: true, fallthrough: false }),
  )

  app.use('/api/admin', adminRoutes)
  app.use('/api', publicRoutes)
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Endpoint tidak ditemukan')))

  // Serve the built React app in production (single deployable)
  const clientDist = storeConfig.server.clientDistDir
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }))
    app.get(/^(?!\/api|\/uploads).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')))
  }

  app.use(errorHandler)
  return app
}

function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, details: error.details })
    return
  }
  if (error instanceof multer.MulterError) {
    const messages: Partial<Record<string, string>> = {
      LIMIT_FILE_SIZE: `Ukuran file maksimal ${storeConfig.media.maxFileSizeBytes / 1024 / 1024} MB per foto`,
      LIMIT_FILE_COUNT: `Maksimal ${storeConfig.media.maxFilesPerUpload} foto per unggahan`,
      LIMIT_UNEXPECTED_FILE: `Gunakan field "photos" dan maksimal ${storeConfig.media.maxFilesPerUpload} foto`,
    }
    res.status(400).json({ error: messages[error.code] ?? error.message })
    return
  }
  if ((error as { status?: number }).status === 404) {
    res.status(404).json({ error: 'File tidak ditemukan' })
    return
  }
  if ((error as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Body JSON tidak valid' })
    return
  }
  console.error('[api] unexpected error', error)
  res.status(500).json({ error: 'Terjadi kesalahan pada server' })
}
