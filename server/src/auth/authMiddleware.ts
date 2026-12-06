import type { NextFunction, Request, Response } from 'express'
import { forbidden, unauthorized } from '../lib/httpError.js'
import { authApi, type TokenClaims } from './authApi.js'

/** Reads the Bearer token when present; never rejects (used for guest-friendly endpoints) */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (header?.startsWith('Bearer ')) {
    const claims = authApi.verify(header.slice(7))
    if (claims) req.auth = claims
  }
  next()
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  optionalAuth(req, res, () => {
    if (!req.auth) return next(unauthorized())
    next()
  })
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, (error?: unknown) => {
    if (error) return next(error)
    if (req.auth?.role !== 'admin') return next(forbidden())
    next()
  })
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: TokenClaims
    }
  }
}
