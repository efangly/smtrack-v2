import { Badge } from '@/components/ui/Badge'
import type { LegacyDevice } from '@/lib/api/legacy/devices'

export function LegacyOnlineBadge({ online }: { online?: boolean | null }) {
  // null = ยังไม่เคยได้รับสถานะจากอุปกรณ์ ไม่ใช่ออฟไลน์
  if (online === null || online === undefined) {
    return <Badge tone="neutral">ไม่ทราบ</Badge>
  }
  return (
    <Badge tone={online ? 'success' : 'error'}>
      {online ? 'ออนไลน์' : 'ออฟไลน์'}
    </Badge>
  )
}

/** อุณหภูมิล่าสุด พร้อมบอกด้วยข้อความเมื่อเกินเกณฑ์ (ไม่พึ่งสีอย่างเดียว) */
export function LegacyTemperature({ device }: { device: LegacyDevice }) {
  const log = device.log[0]
  if (!log) return <span className="text-base-content/50">—</span>

  // เกณฑ์ 0/0 = ยังไม่ได้ตั้ง
  const hasLimits = device.maxTemp > device.minTemp
  const problem = !hasLimits
    ? null
    : log.tempValue > device.maxTemp
      ? 'สูงเกินเกณฑ์'
      : log.tempValue < device.minTemp
        ? 'ต่ำกว่าเกณฑ์'
        : null

  return (
    <span className={`tabular-nums ${problem ? 'text-error' : ''}`}>
      {log.tempValue.toFixed(2)}°C
      {problem && <span className="ml-1 text-xs">({problem})</span>}
    </span>
  )
}
