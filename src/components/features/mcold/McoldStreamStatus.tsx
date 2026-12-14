'use client'

import { LiveStatus } from '@/components/ui/LiveStatus'
import { useMcoldAlarmStore } from '@/store/useMcoldAlarmStore'

export function McoldStreamStatus() {
  const status = useMcoldAlarmStore((state) => state.status)
  return <LiveStatus status={status} />
}
