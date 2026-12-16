'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'

import {
  getTlogDevice,
  getTlogDevices,
  getTlogEvents,
  getTlogTrip,
  getTlogTripRecords,
  getTlogTrips,
} from '@/lib/api/tlog/devices'

// สถานะสดมาทาง stream แล้ว ตัวนี้เป็น fallback และทำให้ป้าย "ขาดการติดต่อ" ขยับตามเวลา
const REFRESH_MS = 120_000

export function useTlogDevices({ enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: ['tlog', 'devices'],
    queryFn: getTlogDevices,
    refetchInterval: REFRESH_MS,
  })
}

export function useTlogDevice(sn: string) {
  return useQuery({
    queryKey: ['tlog', 'device', sn],
    queryFn: () => getTlogDevice(sn),
    refetchInterval: REFRESH_MS,
  })
}

export function useTlogTrips(sn: string, limit: number, offset: number) {
  return useQuery({
    queryKey: ['tlog', 'trips', sn, limit, offset],
    queryFn: () => getTlogTrips(sn, { limit, offset }),
    placeholderData: keepPreviousData,
  })
}

export function useTlogTrip(id: string) {
  return useQuery({
    queryKey: ['tlog', 'trip', id],
    queryFn: () => getTlogTrip(id),
  })
}

export function useTlogTripRecords(id: string) {
  return useQuery({
    queryKey: ['tlog', 'records', id],
    queryFn: () => getTlogTripRecords(id),
  })
}

export function useTlogEvents(sn: string) {
  return useQuery({
    queryKey: ['tlog', 'events', sn],
    queryFn: () => getTlogEvents(sn),
  })
}
