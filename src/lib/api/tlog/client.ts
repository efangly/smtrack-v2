import { createApiClient } from '@/lib/apiClient'

export const TLOG_PROXY_PATH = '/api/tlog'

// ไม่มี envelope: ใช้ response ตามที่ได้ (`{ error }` ของ foam ถูกแปลงโดย toApiError)
export const tlogApiClient = createApiClient(
  TLOG_PROXY_PATH,
  (response) => response,
)
