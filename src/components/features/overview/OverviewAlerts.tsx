'use client'

import Link from 'next/link'

import { EVENT_LABELS } from '@/components/features/mcold/McoldDeviceDetail'
import {
  isProductEnabled,
  mcoldTripPath,
  PRODUCT_LABELS,
  smtrackDevicePath,
  type ProductId,
} from '@/lib/products'
import { formatDateTime } from '@/lib/utils'
import { mcoldAlarmKey, useMcoldAlarmStore } from '@/store/useMcoldAlarmStore'
import { useNotificationFeedStore } from '@/store/useNotificationFeedStore'

interface Alert {
  key: string
  product: ProductId
  path: string
  source: string
  message: string
  time: string
}

/** รวมฝั่ง client จาก stream ที่เปิดอยู่แล้ว — legacy ไม่มี realtime มีแค่หน้าประวัติ */
export function OverviewAlerts() {
  const smtrack = useNotificationFeedStore((state) => state.items)
  const mcold = useMcoldAlarmStore((state) => state.items)

  const alerts: Alert[] = [
    ...(isProductEnabled('smtrack') ? smtrack : []).map((item) => ({
      key: `smtrack:${item.id}`,
      product: 'smtrack' as const,
      path: smtrackDevicePath(item.serial),
      source: item.serial,
      // `message` เป็นรหัส (`PROBE1/TEMP/OVER`) ส่วน `detail` คือข้อความสำหรับคนอ่าน
      message: item.detail || item.message,
      time: item.createAt,
    })),
    ...mcold.map((item) => ({
      key: `mcold:${mcoldAlarmKey(item)}`,
      product: 'mcold' as const,
      path: mcoldTripPath(item.sn, item.tripId),
      source: item.sn,
      message: `${EVENT_LABELS[item.event] ?? item.event}${item.temp === null ? '' : ` ${item.temp}°C`} (หลัง trip จบ)`,
      time: item.time,
    })),
  ].sort((a, b) => Date.parse(b.time) - Date.parse(a.time))

  return (
    <div className="flex flex-col gap-3">
      {alerts.length === 0 ? (
        <p className="py-4 text-center text-sm text-base-content/60">
          รอรับการแจ้งเตือนใหม่ (แสดงเฉพาะที่เข้ามาระหว่างเปิดแอป)
        </p>
      ) : (
        <ul className="scrollbar-slim flex max-h-72 flex-col gap-2 overflow-y-auto text-sm">
          {alerts.map((alert) => (
            <li key={alert.key} className="flex flex-wrap items-baseline gap-2">
              <span className="text-xs text-base-content/50">
                {formatDateTime(alert.time)}
              </span>
              <span className="text-xs">{PRODUCT_LABELS[alert.product]}</span>
              <Link href={alert.path} className="link font-mono text-xs">
                {alert.source}
              </Link>
              <span className="font-medium">{alert.message}</span>
            </li>
          ))}
        </ul>
      )}
      {isProductEnabled('legacy') && (
        <Link href="/legacy/notifications" className="link self-start text-xs">
          ประวัติแจ้งเตือนของ {PRODUCT_LABELS.legacy}
        </Link>
      )}
    </div>
  )
}
