import { z } from 'zod'

import { authApiClient, ensureFreshAccessToken } from '@/lib/apiClient'
import { getStoredRefreshToken } from '@/lib/authToken'
import type { LoginRequest, LoginResult, RefreshResult } from '@/types/auth'

export async function login(payload: LoginRequest): Promise<LoginResult> {
  const { data } = await authApiClient.post('/login', payload)
  return data as LoginResult
}

export async function refreshTokens(token: string): Promise<RefreshResult> {
  const { data } = await authApiClient.post('/refresh', { token })
  return data as RefreshResult
}

/** เพิกถอน refresh token ฝั่ง server — การล้าง token ฝั่ง client ผู้เรียกทำเอง */
export async function revokeSession(): Promise<void> {
  await ensureFreshAccessToken()
  const token = getStoredRefreshToken()
  if (!token) return
  await authApiClient.post('/logout', { token }, { timeout: 5000 })
}

export const AuthHealthSchema = z.looseObject({
  status: z.string().optional(),
})
export type AuthHealth = z.infer<typeof AuthHealthSchema>

export async function getAuthHealth(): Promise<AuthHealth> {
  const { data } = await authApiClient.get('/health')
  return AuthHealthSchema.parse(data)
}
