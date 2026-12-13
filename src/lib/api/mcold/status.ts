import type { DeviceSummary } from '@/lib/products'

export type Connectivity = DeviceSummary['connectivity']

// ⚠️ เกณฑ์ยังเป็นข้อเสนอ รอทีม product ยืนยัน (ดู docs/issues)
// 15 นาที = 3 เท่าของ upload_period_s ค่าเริ่มต้น, 7 ชั่วโมง = รอบเช็คอิน 6 ชม. + เผื่อ
export const LIVE_WITHIN_MS = 15 * 60_000
export const LOST_AFTER_MS = 7 * 60 * 60_000

export const CONNECTIVITY_LABELS: Record<Connectivity, string> = {
  live: 'ติดต่ออยู่',
  stale: 'รอเช็คอิน',
  lost: 'ขาดการติดต่อ',
  unknown: 'ยังไม่เคยติดต่อ',
}

/**
 * ตัดสินจากอายุของ `last_seen_at` เท่านั้น **ไม่ใช้ `online`** — อุปกรณ์แบตเตอรี่
 * ต่อ broker เป็นช่วง ๆ จึง `online=false` เป็นเรื่องปกติ
 */
export function mcoldConnectivity(
  lastSeenAt: string | null,
  now = Date.now(),
): Connectivity {
  if (!lastSeenAt) return 'unknown'
  const age = now - Date.parse(lastSeenAt)
  if (Number.isNaN(age)) return 'unknown'
  if (age <= LIVE_WITHIN_MS) return 'live'
  return age <= LOST_AFTER_MS ? 'stale' : 'lost'
}
