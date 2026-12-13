import { Badge } from '@/components/ui/Badge'
import {
  CONNECTIVITY_LABELS,
  mcoldConnectivity,
  type Connectivity,
} from '@/lib/api/mcold/status'
import type { McoldDevice } from '@/lib/api/mcold/schemas'

const TONE: Record<Connectivity, 'success' | 'warning' | 'error' | 'neutral'> =
  { live: 'success', stale: 'warning', lost: 'error', unknown: 'neutral' }

export function McoldConnectivityBadge({ device }: { device: McoldDevice }) {
  const state = mcoldConnectivity(device.last_seen_at)
  return <Badge tone={TONE[state]}>{CONNECTIVITY_LABELS[state]}</Badge>
}

/** อุณหภูมิจาก status ล่าสุด — หัววัดเสียต้องบอก ไม่ใช่แสดงค่าว่าง */
export function McoldTemperature({ device }: { device: McoldDevice }) {
  const temp = device.last_status?.temp
  if (!temp) return <span className="text-base-content/50">—</span>
  if (!temp.ok || temp.c === null) {
    return <span className="text-error">หัววัดผิดปกติ</span>
  }
  return <span className="tabular-nums">{temp.c.toFixed(1)}°C</span>
}
