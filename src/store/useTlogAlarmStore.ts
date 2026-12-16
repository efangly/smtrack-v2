'use client'

import { create } from 'zustand'

import type { SseStatus } from '@/hooks/useSse'

export interface TlogAlarm {
  sn: string
  tripId: string
  seq: number
  event: string
  temp: number | null
  /** เวลาที่ server ส่ง event (หลัง trip จบ) ไม่ใช่เวลาที่วัด */
  time: string
}

const MAX_ALARMS = 50

export const tlogAlarmKey = (alarm: TlogAlarm) =>
  `${alarm.tripId}:${alarm.seq}`

interface TlogAlarmState {
  items: TlogAlarm[]
  status: SseStatus
  push: (alarm: TlogAlarm) => void
  setStatus: (status: SseStatus) => void
  clear: () => void
}

// เก็บในหน่วยความจำของแท็บเท่านั้น: foam ไม่มีประวัติรวมหรือสถานะอ่านแล้ว
export const useTlogAlarmStore = create<TlogAlarmState>((set) => ({
  items: [],
  status: 'connecting',
  push: (alarm) =>
    set((state) => {
      const key = tlogAlarmKey(alarm)
      // อุปกรณ์ส่ง chunk เดิมซ้ำได้เมื่อ ACK หาย
      if (state.items.some((item) => tlogAlarmKey(item) === key)) return state
      return { items: [alarm, ...state.items].slice(0, MAX_ALARMS) }
    }),
  setStatus: (status) => set({ status }),
  clear: () => set({ items: [] }),
}))
