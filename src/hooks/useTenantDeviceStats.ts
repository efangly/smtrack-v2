'use client'

import { useMemo } from 'react'

import { useDevices } from '@/hooks/useDevices'

export type TenantDeviceStats = {
  online: number
  offline: number
  total: number
}

export function useTenantDeviceStats() {
  const { data: devices, isLoading } = useDevices()

  const statsByTenantId = useMemo(() => {
    const stats = new Map<string, TenantDeviceStats>()

    for (const device of devices ?? []) {
      if (!device.tenantId) continue
      const entry = stats.get(device.tenantId) ?? {
        online: 0,
        offline: 0,
        total: 0,
      }
      if (device.online) entry.online += 1
      else entry.offline += 1
      entry.total += 1
      stats.set(device.tenantId, entry)
    }

    return stats
  }, [devices])

  return { statsByTenantId, isLoading }
}
