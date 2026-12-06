import { httpClient } from '../lib/httpClient'
import type { AuthResult, LoginRequest, PublicUser, RegisterRequest } from '../interface'

export const authApi = new class AuthApi {
  login(input: LoginRequest) {
    return httpClient.post<AuthResult>('/api/auth/login', input)
  }

  register(input: RegisterRequest) {
    return httpClient.post<AuthResult>('/api/auth/register', input)
  }

  me() {
    return httpClient.get<PublicUser>('/api/auth/me')
  }
}()
