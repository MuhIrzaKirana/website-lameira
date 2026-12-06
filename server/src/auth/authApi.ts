import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { storeConfig } from '../config/storeConfig.js'
import { database } from '../db/database.js'
import { conflict, unauthorized } from '../lib/httpError.js'
import { normalizeWhatsapp, toIso } from '../lib/text.js'
import { parseWith } from '../lib/validate.js'
import type { AuthResult, PublicUser, UserRole } from '../interface/index.js'

export const authApi = new class AuthApi {
  async register(raw: unknown): Promise<AuthResult> {
    const input = parseWith(registerSchema, raw)
    const whatsapp = normalizeWhatsapp(input.whatsappNumber)
    const email = input.email ? input.email.toLowerCase() : null

    const clash = await database.one<{ id: string }>(
      'SELECT id FROM users WHERE whatsapp_number = $1 OR ($2::text IS NOT NULL AND email = $2::text)',
      [whatsapp, email],
    )
    if (clash) throw conflict('Nomor WhatsApp atau email sudah terdaftar')

    const row = await database.one<UserRow>(
      `INSERT INTO users (full_name, whatsapp_number, email, password_hash)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [input.fullName, whatsapp, email, await bcrypt.hash(input.password, storeConfig.auth.bcryptRounds)],
    )
    return this.issue(mapUser(row!))
  }

  async login(raw: unknown): Promise<AuthResult> {
    const input = parseWith(loginSchema, raw)
    const identifier = input.identifier.trim()
    const isEmail = identifier.includes('@')
    const row = await database.one<UserRow>(
      isEmail ? 'SELECT * FROM users WHERE email = $1' : 'SELECT * FROM users WHERE whatsapp_number = $1',
      [isEmail ? identifier.toLowerCase() : normalizeWhatsapp(identifier)],
    )
    if (!row) throw unauthorized('Akun tidak ditemukan atau kata sandi salah')
    const valid = await bcrypt.compare(input.password, row.password_hash)
    if (!valid) throw unauthorized('Akun tidak ditemukan atau kata sandi salah')
    return this.issue(mapUser(row))
  }

  async findById(id: string): Promise<PublicUser | null> {
    const row = await database.one<UserRow>('SELECT * FROM users WHERE id = $1::uuid', [id])
    return row ? mapUser(row) : null
  }

  verify(token: string): TokenClaims | null {
    try {
      return jwt.verify(token, storeConfig.auth.jwtSecret) as TokenClaims
    } catch {
      return null
    }
  }

  private issue(user: PublicUser): AuthResult {
    const claims: TokenClaims = { sub: user.id, role: user.role, wa: user.whatsappNumber }
    const token = jwt.sign(claims, storeConfig.auth.jwtSecret, { expiresIn: storeConfig.auth.jwtExpiresIn })
    return { token, user }
  }
}()

function mapUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    fullName: row.full_name,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    role: row.role,
    createdAt: toIso(row.created_at),
  }
}

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{9,20}$/, 'nomor WhatsApp tidak valid'),
  email: z
    .string()
    .trim()
    .email('email tidak valid')
    .max(150)
    .nullish()
    .or(z.literal('').transform(() => null)),
  password: z.string().min(8, 'kata sandi minimal 8 karakter').max(100),
})

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'isi email atau nomor WhatsApp'),
  password: z.string().min(1, 'isi kata sandi'),
})

interface UserRow {
  id: string
  full_name: string
  whatsapp_number: string
  email: string | null
  password_hash: string
  role: UserRole
  created_at: Date
}

export interface TokenClaims {
  sub: string
  role: UserRole
  wa: string
}
