import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { storeConfig } from '../config/storeConfig'
import { httpClient } from '../lib/httpClient'
import { authApi } from './authApi'
import type { LoginRequest, PublicUser, RegisterRequest } from '../interface'

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => {
    const raw = localStorage.getItem(storeConfig.storageKeys.authUser)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as PublicUser
      if (parsed.role === 'admin') {
        localStorage.removeItem(storeConfig.storageKeys.authToken)
        localStorage.removeItem(storeConfig.storageKeys.authUser)
        return null
      }
      return parsed
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState<boolean>(() => Boolean(localStorage.getItem(storeConfig.storageKeys.authToken)))

  useEffect(() => {
    const token = localStorage.getItem(storeConfig.storageKeys.authToken)
    if (!token) {
      setLoading(false)
      return
    }
    authApi
      .me()
      .then((fresh) => {
        if (fresh.role === 'admin') {
          localStorage.removeItem(storeConfig.storageKeys.authToken)
          localStorage.removeItem(storeConfig.storageKeys.authUser)
          setUser(null)
          return
        }
        setUser(fresh)
        localStorage.setItem(storeConfig.storageKeys.authUser, JSON.stringify(fresh))
      })
      .catch(() => {
        localStorage.removeItem(storeConfig.storageKeys.authToken)
        localStorage.removeItem(storeConfig.storageKeys.authUser)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const persistCustomer = (token: string, nextUser: PublicUser) => {
    localStorage.setItem(storeConfig.storageKeys.authToken, token)
    localStorage.setItem(storeConfig.storageKeys.authUser, JSON.stringify(nextUser))
    setUser(nextUser)
  }

  const login = async (input: LoginRequest) => {
    const res = await authApi.login(input)
    if (res.user.role === 'admin') {
      localStorage.removeItem(storeConfig.storageKeys.authToken)
      localStorage.removeItem(storeConfig.storageKeys.authUser)
      httpClient.setAdminSession(res.token, res.user)
      return res.user
    }
    persistCustomer(res.token, res.user)
    return res.user
  }

  const register = async (input: RegisterRequest) => {
    const res = await authApi.register(input)
    persistCustomer(res.token, res.user)
    return res.user
  }

  const logout = () => {
    httpClient.clearAdminSession()
    localStorage.removeItem(storeConfig.storageKeys.authToken)
    localStorage.removeItem(storeConfig.storageKeys.authUser)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin: false, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

interface AuthContextValue {
  user: PublicUser | null
  loading: boolean
  isAdmin: boolean
  login: (input: LoginRequest) => Promise<PublicUser>
  register: (input: RegisterRequest) => Promise<PublicUser>
  logout: () => void
}
