'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'

import {
  getMcoldDevice,
  getMcoldDevices,
  getMcoldEvents,
  getMcoldTrip,
  getMcoldTripRecords,
  getMcoldTrips,
} from '@/lib/api/mcold/devices'

// สถานะสดมาทาง stream แล้ว ตัวนี้เป็น fallback และทำให้ป้าย "ขาดการติดต่อ" ขยับตามเวลา
const REFRESH_MS = 120_000

export function useMcoldDevices({ enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: ['mcold', 'devices'],
    queryFn: getMcoldDevices,
    refetchInterval: REFRESH_MS,
  })
}

export function useMcoldDevice(sn: string) {
  return useQuery({
    queryKey: ['mcold', 'device', sn],
    queryFn: () => getMcoldDevice(sn),
    refetchInterval: REFRESH_MS,
  })
}

export function useMcoldTrips(sn: string, limit: number, offset: number) {
  return useQuery({
    queryKey: ['mcold', 'trips', sn, limit, offset],
    queryFn: () => getMcoldTrips(sn, { limit, offset }),
    placeholderData: keepPreviousData,
  })
}

export function useMcoldTrip(id: string) {
  return useQuery({
    queryKey: ['mcold', 'trip', id],
    queryFn: () => getMcoldTrip(id),
  })
}

export function useMcoldTripRecords(id: string) {
  return useQuery({
    queryKey: ['mcold', 'records', id],
    queryFn: () => getMcoldTripRecords(id),
  })
}

export function useMcoldEvents(sn: string) {
  return useQuery({
    queryKey: ['mcold', 'events', sn],
    queryFn: () => getMcoldEvents(sn),
  })
}
