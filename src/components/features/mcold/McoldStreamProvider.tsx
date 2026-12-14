'use client'

import { useEffect, type ReactNode } from 'react'

import { useMcoldStream } from '@/hooks/useMcoldStream'
import { isProductEnabled } from '@/lib/products'
import { useAuthStore } from '@/store/useAuthStore'
import { useMcoldAlarmStore } from '@/store/useMcoldAlarmStore'

// mount ที่ layout หลักเพื่อให้ศูนย์แจ้งเตือนได้ `alarm` ทุกหน้า — หนึ่ง connection ต่อแท็บ
function McoldStream() {
  const status = useMcoldStream()
  const setStatus = useMcoldAlarmStore((state) => state.setStatus)
  const clear = useMcoldAlarmStore((state) => state.clear)
  const userId = useAuthStore((state) => state.payload?.id)

  useEffect(() => setStatus(status), [status, setStatus])
  // เปลี่ยนบัญชีในแท็บเดิมต้องไม่เห็นแจ้งเตือนของบัญชีก่อน
  useEffect(() => clear, [userId, clear])

  return null
}

export function McoldStreamProvider({ children }: { children: ReactNode }) {
  return (
    <>
      {isProductEnabled('mcold') && <McoldStream />}
      {children}
    </>
  )
}
