import { createApp } from './httpApp.js'
import { storeConfig } from './config/storeConfig.js'
import { database } from './db/database.js'
import { dbBootstrap } from './db/bootstrap.js'
import { mediaApi } from './media/mediaApi.js'
import type { Request, Response } from 'express'

const app = createApp()
let initialization: Promise<boolean> | null = null

async function main() {
  const seeded = await ensureInitialized()
  const server = app.listen(storeConfig.server.port, () => {
    console.log(
      `[api] ${storeConfig.storeName} listening on http://localhost:${storeConfig.server.port} ` +
        `(db: ${database.mode}${seeded ? ', freshly seeded' : ''})`,
    )
  })

  const shutdown = () => {
    server.close(() => {
      database.close().finally(() => process.exit(0))
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

export default async function handler(req: Request, res: Response) {
  await ensureInitialized()
  return app(req, res)
}

if (!process.env.VERCEL) {
  main().catch((error) => {
    console.error('[api] failed to start', error)
    process.exit(1)
  })
}

function ensureInitialized() {
  if (!initialization) {
    initialization = initialize()
  }
  return initialization
}

async function initialize() {
  assertProductionConfig()
  const seeded = await dbBootstrap.ensure()
  await mediaApi.ensureStorage()
  return seeded
}

function assertProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return
  const problems: string[] = []
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    problems.push('JWT_SECRET minimal 32 karakter')
  }
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 10) {
    problems.push('ADMIN_PASSWORD minimal 10 karakter')
  }
  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    problems.push('DATABASE_URL Neon wajib diisi saat deploy ke Vercel')
  }
  if (!process.env.ADMIN_EMAIL) problems.push('ADMIN_EMAIL wajib diisi')
  if (!process.env.CORS_ORIGIN || process.env.CORS_ORIGIN === '*') {
    problems.push('CORS_ORIGIN harus berisi domain frontend, bukan *')
  }
  if (problems.length > 0) {
    throw new Error(`Konfigurasi production belum aman: ${problems.join('; ')}`)
  }
}
