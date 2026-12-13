'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { getLegacyArchiveMonths } from '@/lib/api/legacy/archive'
import {
  getLegacyDevice,
  getLegacyDevices,
  type LegacyDeviceQuery,
} from '@/lib/api/legacy/devices'
import { getLegacyGraph } from '@/lib/api/legacy/graph'
import {
  getLegacyAlertHistory,
  getLegacyDeviceAlerts,
} from '@/lib/api/legacy/notifications'

// legacy ไม่มี realtime จึง refetch ตามรอบ
const REFRESH_MS = 60_000
// server cache กราฟไว้ 30 นาที ยิงถี่กว่านี้ก็ได้ข้อมูลเดิม
const GRAPH_REFRESH_MS = 5 * 60_000

export function useLegacyDevices(params: LegacyDeviceQuery) {
  return useQuery({
    queryKey: ['legacy', 'devices', params],
    queryFn: () => getLegacyDevices(params),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })
}

export function useLegacyDevice(sn: string) {
  return useQuery({
    queryKey: ['legacy', 'device', sn],
    queryFn: () => getLegacyDevice(sn),
    refetchInterval: REFRESH_MS,
  })
}

export function useLegacyGraph(sn: string, filter: string) {
  return useQuery({
    queryKey: ['legacy', 'graph', sn, filter],
    queryFn: () => getLegacyGraph(sn, filter),
    enabled: !!filter,
    refetchInterval: GRAPH_REFRESH_MS,
  })
}

export function useLegacyDeviceAlerts(sn: string) {
  return useQuery({
    queryKey: ['legacy', 'alerts', sn],
    queryFn: () => getLegacyDeviceAlerts(sn),
    refetchInterval: REFRESH_MS,
  })
}

export function useLegacyAlertHistory(date: string) {
  return useQuery({
    queryKey: ['legacy', 'alert-history', date],
    queryFn: () => getLegacyAlertHistory(date || undefined),
    // วันย้อนหลังไม่เปลี่ยนแล้ว
    refetchInterval: date ? false : REFRESH_MS,
  })
}

export function useLegacyArchiveMonths() {
  return useQuery({
    queryKey: ['legacy', 'archive-months'],
    queryFn: getLegacyArchiveMonths,
  })
}
