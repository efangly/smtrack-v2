'use client'

import { create } from 'zustand'

import type { SseStatus } from '@/hooks/useSse'

export interface McoldAlarm {
  sn: string
  tripId: string
  seq: number
  event: string
  temp: number | null
  /** เวลาที่ server ส่ง event (หลัง trip จบ) ไม่ใช่เวลาที่วัด */
  time: string
}

const MAX_ALARMS = 50

export const mcoldAlarmKey = (alarm: McoldAlarm) =>
  `${alarm.tripId}:${alarm.seq}`

interface McoldAlarmState {
  items: McoldAlarm[]
  status: SseStatus
  push: (alarm: McoldAlarm) => void
  setStatus: (status: SseStatus) => void
  clear: () => void
}

// เก็บในหน่วยความจำของแท็บเท่านั้น: foam ไม่มีประวัติรวมหรือสถานะอ่านแล้ว
export const useMcoldAlarmStore = create<McoldAlarmState>((set) => ({
  items: [],
  status: 'connecting',
  push: (alarm) =>
    set((state) => {
      const key = mcoldAlarmKey(alarm)
      // อุปกรณ์ส่ง chunk เดิมซ้ำได้เมื่อ ACK หาย
      if (state.items.some((item) => mcoldAlarmKey(item) === key)) return state
      return { items: [alarm, ...state.items].slice(0, MAX_ALARMS) }
    }),
  setStatus: (status) => set({ status }),
  clear: () => set({ items: [] }),
}))
