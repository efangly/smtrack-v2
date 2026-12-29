'use client'

import { useQuery } from '@tanstack/react-query'

import { getDeviceByStaticName, getDevices } from '@/lib/api/devices'

export function useDevices(params: { search?: string } = {}) {
  return useQuery({
    queryKey: ['devices', params],
    queryFn: () => getDevices(params),
    // สถานะ online/offline อัปเดตแบบเรียลไทม์ผ่าน RealtimeFeedProvider (SSE) แล้ว
    // ตัวนี้เหลือไว้เป็น fallback เผื่อ SSE connection หลุด/reconnect ไม่ทัน
    refetchInterval: 120_000,
  })
}

/** ชื่ออุปกรณ์ของจุดติดตั้งสำหรับ breadcrumb — `null` = ไม่ต้องดึง */
export function useDeviceName(staticName: string | null) {
  return useQuery({
    // ไม่ขึ้นต้นด้วย 'devices' เพราะ RealtimeFeedProvider patch cache กลุ่มนั้น
    queryKey: ['device-name', staticName],
    queryFn: () => getDeviceByStaticName(staticName as string),
    enabled: staticName !== null,
    select: (device) => device.name,
  })
}
