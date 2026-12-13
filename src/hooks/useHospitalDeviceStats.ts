'use client'

import { useMemo } from 'react'

import { useDevices } from '@/hooks/useDevices'

export type HospitalDeviceStats = {
  online: number
  offline: number
  total: number
}

// id ของโรงพยาบาลเดิมกับ tenant ใน auth v2 ตรงกัน จึงนับจาก `device.tenantId` ได้ตรง ๆ
export function useHospitalDeviceStats() {
  const { data: devices, isLoading } = useDevices()

  const statsByHospitalId = useMemo(() => {
    const stats = new Map<string, HospitalDeviceStats>()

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

  return { statsByHospitalId, isLoading }
}
