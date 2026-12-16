import { Badge } from '@/components/ui/Badge'
import {
  CONNECTIVITY_LABELS,
  tlogConnectivity,
  type Connectivity,
} from '@/lib/api/tlog/status'
import type { TlogDevice } from '@/lib/api/tlog/schemas'

const TONE: Record<Connectivity, 'success' | 'warning' | 'error' | 'neutral'> =
  { live: 'success', stale: 'warning', lost: 'error', unknown: 'neutral' }

export function TlogConnectivityBadge({ device }: { device: TlogDevice }) {
  const state = tlogConnectivity(device.last_seen_at)
  return <Badge tone={TONE[state]}>{CONNECTIVITY_LABELS[state]}</Badge>
}

/** อุณหภูมิจาก status ล่าสุด — หัววัดเสียต้องบอก ไม่ใช่แสดงค่าว่าง */
export function TlogTemperature({ device }: { device: TlogDevice }) {
  const temp = device.last_status?.temp
  if (!temp) return <span className="text-base-content/50">—</span>
  if (!temp.ok || temp.c === null) {
    return <span className="text-error">หัววัดผิดปกติ</span>
  }
  return <span className="tabular-nums">{temp.c.toFixed(1)}°C</span>
}
