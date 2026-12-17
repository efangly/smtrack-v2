'use client'

import { useEffect, useRef, useState } from 'react'

import { ensureFreshAccessToken } from '@/lib/apiClient'
import { getStoredToken, isTokenExpired } from '@/lib/authToken'
import { useAuthStore } from '@/store/useAuthStore'

export type SseStatus = 'connecting' | 'open' | 'error' | 'reconnecting'

const INITIAL_RETRY_DELAY_MS = 1000
const MAX_RETRY_DELAY_MS = 30000
const JITTER_RATIO = 0.2

function getRetryDelay(attempt: number) {
  const base = Math.min(
    INITIAL_RETRY_DELAY_MS * 2 ** attempt,
    MAX_RETRY_DELAY_MS,
  )
  const jitter = base * JITTER_RATIO * (Math.random() * 2 - 1)
  return Math.max(0, base + jitter)
}

export function useSse<T>(
  path: string,
  eventName: string,
  onEvent: (data: T) => void,
) {
  return useSseChannels(path, {
    [eventName]: (data) => onEvent(data as T),
  })
}

/**
 * เหมือน useSse แต่รับ event หลายชื่อบน EventSource เดียวกัน — ใช้กับ endpoint
 * multiplexed ที่ยิงหลาย channel มาบน connection เดียว (เช่น `/stream?channels=...`)
 *
 * เมื่อ connection หลุด จะ retry ใหม่อัตโนมัติด้วย exponential backoff (มี jitter,
 * ไม่มี cap จำนวนครั้ง) แทนที่จะพึ่ง browser auto-reconnect เฉย ๆ — และ build
 * URL/token ใหม่ทุกครั้งที่ retry เผื่อ token ถูก refresh ระหว่างที่หลุดอยู่
 *
 * `path` เป็น null = ไม่เปิด connection
 */
export function useSseChannels(
  path: string | null,
  handlers: Record<string, (data: unknown) => void>,
) {
  const handlersRef = useRef(handlers)
  const [status, setStatus] = useState<SseStatus>('connecting')

  useEffect(() => {
    handlersRef.current = handlers
  })

  const eventNames = Object.keys(handlers).sort().join(',')

  // server อ่านสิทธิ์ตอนเปิด connection เท่านั้น — role/tenant/department เปลี่ยน
  // (รู้ได้หลัง refresh) ต้องเปิดใหม่ ส่วนการต่ออายุ token เฉย ๆ ไม่ต้อง
  const sessionScope = useAuthStore(({ payload }) =>
    payload
      ? `${payload.role}|${payload.tenantId}|${payload.departmentIds?.join(',')}`
      : '',
  )

  useEffect(() => {
    if (path === null) return
    let cancelled = false
    let retryTimer: ReturnType<typeof setTimeout> | null = null
    let attempt = 0
    let activeConnection: {
      source: EventSource
      listeners: {
        name: string
        handleEvent: (event: MessageEvent<string>) => void
      }[]
      handleOpen: () => void
      handleError: () => void
    } | null = null

    const teardown = () => {
      if (!activeConnection) return
      const { source, listeners, handleOpen, handleError } = activeConnection
      for (const { name, handleEvent } of listeners) {
        source.removeEventListener(name, handleEvent)
      }
      source.removeEventListener('open', handleOpen)
      source.removeEventListener('error', handleError)
      source.close()
      activeConnection = null
    }

    const open = () => {
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''
      // EventSource ไม่รองรับการตั้ง header เอง จึงต้องแนบ token ผ่าน query
      // param แทน — backend (SseAuthGuard) รองรับทั้ง Authorization header
      // และ ?token= สำหรับ endpoint กลุ่มนี้
      const token = getStoredToken()
      const url = new URL(`${baseUrl}${path}`, window.location.origin)
      if (token) url.searchParams.set('token', token)
      const source = new EventSource(url.toString())

      const listeners = eventNames.split(',').map((name) => {
        const handleEvent = (event: MessageEvent<string>) => {
          try {
            handlersRef.current[name]?.(JSON.parse(event.data))
          } catch {
            // ignore malformed payloads
          }
        }
        source.addEventListener(name, handleEvent)
        return { name, handleEvent }
      })

      const handleOpen = () => {
        attempt = 0
        setStatus('open')
      }

      const handleError = () => {
        teardown()
        if (cancelled) return

        setStatus('error')
        const delay = getRetryDelay(attempt)
        attempt += 1
        retryTimer = setTimeout(() => {
          if (cancelled) return
          setStatus('reconnecting')
          connect()
        }, delay)
      }

      source.addEventListener('open', handleOpen)
      source.addEventListener('error', handleError)

      activeConnection = { source, listeners, handleOpen, handleError }
    }

    // EventSource ส่งได้แค่ token ใน URL และไม่บอกว่า error เพราะ 401 — ต้องต่ออายุ
    // ก่อนเปิดเอง ไม่งั้นจะ reconnect ด้วย token หมดอายุไปเรื่อย ๆ
    function connect() {
      const token = getStoredToken()
      if (!token || !isTokenExpired(token)) {
        open()
        return
      }
      ensureFreshAccessToken()
        .catch(() => {})
        .finally(() => {
          if (!cancelled) open()
        })
    }

    connect()

    return () => {
      cancelled = true
      if (retryTimer) clearTimeout(retryTimer)
      teardown()
    }
  }, [path, eventNames, sessionScope])

  return status
}
