import { createApiClient } from '@/lib/apiClient'

export const MCOLD_PROXY_PATH = '/api/mcold'

// ไม่มี envelope: ใช้ response ตามที่ได้ (`{ error }` ของ foam ถูกแปลงโดย toApiError)
export const mcoldApiClient = createApiClient(
  MCOLD_PROXY_PATH,
  (response) => response,
)
