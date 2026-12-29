'use client'

import { useTelemetryLiveFeed } from '@/hooks/useTelemetryLiveFeed'

/** เปิด stream ของอุปกรณ์ตัวนี้ไว้อัปเดตข้อมูล ไม่แสดงอะไรบนหน้า */
export function TelemetryLiveFeed({ serial }: { serial: string }) {
  useTelemetryLiveFeed(serial)
  return null
}
