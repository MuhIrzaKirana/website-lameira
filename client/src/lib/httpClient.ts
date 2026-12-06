import { storeConfig } from '../config/storeConfig'
import type { ApiErrorBody, PublicUser } from '../interface'

const ADMIN_SESSION_IDLE_MS = 30 * 60 * 1000

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message)
  }
}

export const httpClient = new class HttpClient {
  private transientAdminToken: string | null = null

  setTransientAdminToken(token: string | null) {
    this.transientAdminToken = token
  }

  hasTransientAdminToken() {
    return Boolean(this.getStoredAdminToken())
  }

  setAdminSession(token: string, user: PublicUser) {
    this.transientAdminToken = token
    sessionStorage.setItem(storeConfig.storageKeys.adminSessionToken, token)
    sessionStorage.setItem(storeConfig.storageKeys.adminSessionUser, JSON.stringify(user))
    sessionStorage.setItem(storeConfig.storageKeys.adminSessionActivity, String(Date.now()))
  }

  getAdminUser() {
    if (!this.getStoredAdminToken()) return null
    const raw = sessionStorage.getItem(storeConfig.storageKeys.adminSessionUser)
    if (!raw) return null
    try {
      const user = JSON.parse(raw) as PublicUser
      return user.role === 'admin' ? user : null
    } catch {
      this.clearAdminSession()
      return null
    }
  }

  touchAdminSession() {
    if (!this.getStoredAdminToken()) return
    sessionStorage.setItem(storeConfig.storageKeys.adminSessionActivity, String(Date.now()))
  }

  clearAdminSession() {
    this.transientAdminToken = null
    sessionStorage.removeItem(storeConfig.storageKeys.adminSessionToken)
    sessionStorage.removeItem(storeConfig.storageKeys.adminSessionUser)
    sessionStorage.removeItem(storeConfig.storageKeys.adminSessionActivity)
  }

  getToken() {
    const storedAdminToken = this.getStoredAdminToken()
    const adminToken = storedAdminToken ? this.transientAdminToken ?? storedAdminToken : null
    if (adminToken) {
      this.touchAdminSession()
      return adminToken
    }
    this.transientAdminToken = null
    return localStorage.getItem(storeConfig.storageKeys.authToken)
  }

  private getStoredAdminToken() {
    const token = sessionStorage.getItem(storeConfig.storageKeys.adminSessionToken)
    const lastActivity = Number(sessionStorage.getItem(storeConfig.storageKeys.adminSessionActivity))
    if (!token || !lastActivity || Date.now() - lastActivity >= ADMIN_SESSION_IDLE_MS) {
      if (token || lastActivity) this.clearAdminSession()
      return null
    }
    return token
  }

  async get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T> {
    const url = buildUrl(path, query)
    return this.request<T>(url, { method: 'GET' })
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    })
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(path, { method: 'PUT', body: JSON.stringify(body) })
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) })
  }

  async delete<T = void>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'DELETE' })
  }

  private async request<T>(url: string, init: RequestInit): Promise<T> {
    const headers = new Headers(init.headers)
    const token = this.getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }

    const response = await fetch(resolveApiUrl(url), { ...init, headers })
    if (response.status === 204) return undefined as T

    const text = await response.text()
    const payload = text ? safeParseJson(text) : null
    if (!response.ok) {
      const errorBody = payload as ApiErrorBody | null
      throw new ApiClientError(
        response.status,
        errorBody?.error ?? `Permintaan gagal (${response.status})`,
        errorBody?.details,
      )
    }
    return payload as T
  }
}()

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>) {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue
    params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

function resolveApiUrl(path: string) {
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  if (!apiBaseUrl || /^https?:\/\//i.test(path)) return path
  return `${apiBaseUrl}${path}`
}

function safeParseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
