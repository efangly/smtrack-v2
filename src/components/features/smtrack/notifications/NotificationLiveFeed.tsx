'use client'

import { useNotificationLiveFeed } from '@/hooks/useNotificationLiveFeed'

/** เปิด stream ของอุปกรณ์ตัวนี้ไว้อัปเดตข้อมูล ไม่แสดงอะไรบนหน้า */
export function NotificationLiveFeed({ serial }: { serial: string }) {
  useNotificationLiveFeed(serial)
  return null
}
