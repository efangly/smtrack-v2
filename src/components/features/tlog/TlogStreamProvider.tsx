'use client'

import { useEffect, type ReactNode } from 'react'

import { useTlogStream } from '@/hooks/useTlogStream'
import { isProductEnabled } from '@/lib/products'
import { useAuthStore } from '@/store/useAuthStore'
import { useTlogAlarmStore } from '@/store/useTlogAlarmStore'

// mount ที่ layout หลักเพื่อให้ศูนย์แจ้งเตือนได้ `alarm` ทุกหน้า — หนึ่ง connection ต่อแท็บ
function TlogStream() {
  const status = useTlogStream()
  const setStatus = useTlogAlarmStore((state) => state.setStatus)
  const clear = useTlogAlarmStore((state) => state.clear)
  const userId = useAuthStore((state) => state.payload?.id)

  useEffect(() => setStatus(status), [status, setStatus])
  // เปลี่ยนบัญชีในแท็บเดิมต้องไม่เห็นแจ้งเตือนของบัญชีก่อน
  useEffect(() => clear, [userId, clear])

  return null
}

export function TlogStreamProvider({ children }: { children: ReactNode }) {
  return (
    <>
      {isProductEnabled('tlog') && <TlogStream />}
      {children}
    </>
  )
}
