import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'

import {
  getStoredRefreshToken,
  getStoredToken,
  isTokenExpired,
} from '@/lib/authToken'
import { useAuthStore } from '@/store/useAuthStore'
import type { RefreshResult } from '@/types/auth'

export class ApiError extends Error {
  statusCode: number
  path?: string
  // request config ที่ทำให้ error นี้เกิด — จำเป็นสำหรับ interceptor ที่ต่อคิว
  // หลัง toApiError เพราะมันไม่ได้รับ AxiosError ตัวจริงอีกแล้ว (ดู refresh flow ล่างสุด)
  config?: InternalAxiosRequestConfig

  constructor(
    message: string,
    statusCode: number,
    path?: string,
    config?: InternalAxiosRequestConfig,
  ) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.path = path
    this.config = config
  }
}

/**
 * 202 ไม่ใช่ error: backend กำลังดึงข้อมูลช่วงเก่ากลับจาก archive ต้องรอ
 * `retryAfterSeconds` แล้วยิง URL เดิมซ้ำ (ดู retry ใน `queryClient.ts`)
 */
export class RestoringError extends Error {
  retryAfterSeconds: number

  constructor(retryAfterSeconds: number) {
    super('กำลังดึงข้อมูลย้อนหลังจาก archive กรุณารอสักครู่')
    this.name = 'RestoringError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export function attachAuthHeader(
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig {
  const token = getStoredToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
}

// client ตั้ง Content-Type: application/json ไว้เป็นค่าเริ่มต้น ซึ่งจะทับ multipart
// ของ FormData ทำให้ request ไม่มี boundary — backend อ่านไฟล์ไม่เจอแล้วตอบ 200 เฉยๆ
// โดยไม่บันทึกรูป ต้องถอด header ทิ้งเพื่อให้เบราว์เซอร์ใส่ boundary ให้เอง
export function stripJsonContentTypeForFormData(
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }
  return config
}

// Backend wraps every successful response as
// { success, message, data, timestamp, statusCode } — unwrap to the payload
// so callers can parse `data` directly as the resource shape.
export function unwrapEnvelope(response: AxiosResponse): AxiosResponse {
  // ต้องเช็คก่อนอ่าน data ไม่งั้น `data: null` จะถูกเข้าใจว่าไม่มีข้อมูล
  if (response.status === 202 && response.data?.retryAfterSeconds) {
    throw new RestoringError(Number(response.data.retryAfterSeconds))
  }
  if (
    response.data &&
    typeof response.data === 'object' &&
    'success' in response.data
  ) {
    const envelope = response.data
    response.data = envelope.data
    // endpoint ที่คืน Paginated<T> (เช่น GET /notifications) ใส่ meta เป็น sibling
    // ของ data ไม่ได้ซ้อนอยู่ข้างใน — เก็บไว้ที่ตัว response เองก่อนโดน reassign ทับ
    // ด้านบน ไม่งั้น meta.total/totalPages จะหายไปเงียบๆ
    if (envelope.meta !== undefined) {
      ;(response as EnvelopeResponse).meta = envelope.meta
    }
  }
  return response
}

export interface EnvelopeResponse<T = unknown> extends AxiosResponse<T> {
  meta?: unknown
}

export function toApiError(error: unknown): unknown {
  if (axios.isAxiosError(error) && error.response) {
    const body = error.response.data as
      | {
          message?: string | string[]
          error?: string
          statusCode?: number
          path?: string
        }
      | undefined
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : (body?.message ?? body?.error ?? error.message)
    return new ApiError(
      message,
      body?.statusCode ?? error.response.status,
      body?.path,
      error.config,
    )
  }
  return error
}

/**
 * client ของทุก service/ระบบ: แนบ token, แปลง error เป็น `ApiError` และ refresh
 * เมื่อเจอ 401 เหมือนกันหมด ต่างกันแค่การแกะ response — ระบบที่ envelope ไม่เหมือน
 * `/log`, `/auth` (หรือไม่มี envelope) ส่ง `unwrap` ของตัวเองมา
 */
export function createApiClient(
  baseURL: string | undefined,
  unwrap: (response: AxiosResponse) => AxiosResponse = unwrapEnvelope,
): AxiosInstance {
  const client = axios.create({
    baseURL,
    headers: { 'Content-Type': 'application/json' },
  })

  client.interceptors.request.use(attachAuthHeader)
  client.interceptors.request.use(stripJsonContentTypeForFormData)
  client.interceptors.response.use(unwrap)
  client.interceptors.response.use(
    (response) => response,
    (error) => Promise.reject(toApiError(error)),
  )
  // ต้องต่อหลัง toApiError — refresh handler อ่าน status/config จาก ApiError
  attachRefreshInterceptor(client)

  return client
}

let redirecting = false

// window.location.href ด้านล่างทำ full reload อยู่แล้ว จึงไม่ต้อง reset flag นี้ —
// กันแค่ไม่ให้ request ที่ 401 พร้อมกันหลายตัวเรียก logout()/set location ซ้ำ
function redirectToLogin(): void {
  if (redirecting) return
  redirecting = true
  useAuthStore.getState().logout()
  if (typeof window !== 'undefined') {
    window.location.href = '/login'
  }
}

declare module 'axios' {
  export interface InternalAxiosRequestConfig {
    _retry?: boolean
  }
}

// interceptor ตัวนี้ถูกลงทะเบียนหลัง toApiError ใน createApiClient จึงได้รับ
// `ApiError` ไม่ใช่ `AxiosError` — ต้องอ่าน status/config จาก ApiError เป็นทางหลัก
// (เคสที่ยัง axios อยู่จะเกิดได้เฉพาะ error ที่ไม่มี response เช่น network error)
function extractErrorContext(error: unknown): {
  status: number | null
  config: InternalAxiosRequestConfig | undefined
} {
  if (error instanceof ApiError) {
    return { status: error.statusCode, config: error.config }
  }
  if (axios.isAxiosError(error)) {
    return { status: error.response?.status ?? null, config: error.config }
  }
  return { status: null, config: undefined }
}

// request /refresh ตัวเดียวต่อรอบ token หมดอายุ — ถ้า authApiClient หลาย request
// โดน 401 พร้อมกัน ต้องรอ refresh ตัวแรกตัวเดียวแล้ว retry ด้วย token ใหม่ ไม่งั้น
// backend ที่ rotate refresh token จะทำให้ request ที่มาทีหลังใช้ refresh token
// ที่ถูกเปลี่ยนไปแล้ว ล้มเหลว แล้วเด้งไป login ทั้งที่ session จริงยังใช้ได้
let refreshPromise: Promise<RefreshResult> | null = null

async function performRefresh(refreshToken: string): Promise<RefreshResult> {
  const raw = await axios.post<{ data: RefreshResult }>(
    `${process.env.NEXT_PUBLIC_AUTH_API_BASE_URL}/refresh`,
    { token: refreshToken },
  )
  return raw.data.data
}

// เน็ตหลุดหรือ server ล่มชั่วคราวไม่ได้แปลว่า session ใช้ไม่ได้ — access token
// อายุ 15 นาที ถ้า logout ทุกครั้งที่ refresh พลาด ผู้ใช้จะหลุดบ่อยมาก
function isTransientError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false
  const status = error.response?.status
  return status === undefined || status === 429 || status >= 500
}

/**
 * ต่ออายุ token แบบ single-flight ทั้งแท็บ ใช้ร่วมกันทั้ง REST และ SSE ถ้า refresh
 * ถูกปฏิเสธจะ logout แล้วพาไปหน้า login
 */
export function refreshSession(): Promise<RefreshResult> {
  if (refreshPromise) return refreshPromise

  const refreshToken = getStoredRefreshToken()
  if (!refreshToken) {
    redirectToLogin()
    return Promise.reject(new ApiError('กรุณาเข้าสู่ระบบอีกครั้ง', 401))
  }

  refreshPromise = performRefresh(refreshToken)
    .catch((error) => {
      // อีกแท็บ refresh ไปก่อนด้วย refresh token ตัวเดียวกัน — ใช้ token คู่ใหม่
      // ที่แท็บนั้นเก็บไว้แทน
      const latestRefresh = getStoredRefreshToken()
      const latestToken = getStoredToken()
      if (latestToken && latestRefresh && latestRefresh !== refreshToken) {
        return { token: latestToken, refreshToken: latestRefresh }
      }
      if (!isTransientError(error)) redirectToLogin()
      throw error
    })
    .then((result) => {
      useAuthStore.getState().setTokens(result.token, result.refreshToken)
      return result
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

/** ต่ออายุก่อนเรียกของที่ refresh เองไม่ได้ตอนเจอ 401 เช่น EventSource */
export async function ensureFreshAccessToken(): Promise<void> {
  const token = getStoredToken()
  if (token && isTokenExpired(token) && getStoredRefreshToken()) {
    await refreshSession()
  }
}

// refreshPromise เป็นตัวแปรเดียวร่วมกันข้ามทุก client จึงยิง /refresh แค่ครั้งเดียว
// แม้ 401 มาจากหลาย client พร้อมกัน
function attachRefreshInterceptor(client: AxiosInstance): void {
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const { status, config } = extractErrorContext(error)

      const isAuthEndpoint =
        config?.url === '/login' ||
        config?.url === '/refresh' ||
        config?.url === '/logout'

      if (status !== 401 || !config || config._retry || isAuthEndpoint) {
        return Promise.reject(error)
      }

      await refreshSession()
      config._retry = true
      return client(config)
    },
  )
}

export const apiClient = createApiClient(process.env.NEXT_PUBLIC_API_BASE_URL)

export const authApiClient = createApiClient(
  process.env.NEXT_PUBLIC_AUTH_API_BASE_URL,
)
