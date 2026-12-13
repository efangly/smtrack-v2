import { createApiClient } from '@/lib/apiClient'

// envelope เป็น { success, message, data } ไม่มี meta — ตัวแกะมาตรฐานใช้ได้
export const legacyApiClient = createApiClient(
  process.env.NEXT_PUBLIC_LEGACY_API_BASE_URL,
)
