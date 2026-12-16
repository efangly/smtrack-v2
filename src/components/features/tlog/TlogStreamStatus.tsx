'use client'

import { LiveStatus } from '@/components/ui/LiveStatus'
import { useTlogAlarmStore } from '@/store/useTlogAlarmStore'

export function TlogStreamStatus() {
  const status = useTlogAlarmStore((state) => state.status)
  return <LiveStatus status={status} />
}
