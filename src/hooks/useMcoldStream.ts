'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import type { SseStatus } from '@/hooks/useSse'
import { ensureFreshAccessToken, refreshSession } from '@/lib/apiClient'
import { MCOLD_PROXY_PATH } from '@/lib/api/mcold/client'
import { createSseParser } from '@/lib/api/mcold/sse'
import { applyMcoldFrame } from '@/lib/api/mcold/stream'
import { getStoredToken, isTokenExpired } from '@/lib/authToken'
import { useAuthStore } from '@/store/useAuthStore'

// server ส่ง `: ping` ทุก 15 วินาที เงียบเกินนี้ถือว่าหลุด
const IDLE_LIMIT_MS = 45_000
const MAX_RETRY_DELAY_MS = 30_000
const ALARM_DEBOUNCE_MS = 2_000

/** stream เดียวของ mCOLD ต่อแท็บ — เรียกจาก provider ของ layout เท่านั้น */
export function useMcoldStream(): SseStatus {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<SseStatus>('connecting')
  // server อ่านสิทธิ์ตอนเปิด connection เท่านั้น token ใหม่ = เปิดใหม่
  const token = useAuthStore((state) => state.token)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    let attempt = 0
    let retry: ReturnType<typeof setTimeout> | undefined
    let alarmTimer: ReturnType<typeof setTimeout> | undefined
    let abort: AbortController | undefined
    const alarmed = new Set<string>()

    const queueAlarm = (sn: string) => {
      alarmed.add(sn)
      clearTimeout(alarmTimer)
      alarmTimer = setTimeout(() => {
        for (const item of alarmed) {
          queryClient.invalidateQueries({ queryKey: ['mcold', 'events', item] })
          queryClient.invalidateQueries({ queryKey: ['mcold', 'trips', item] })
        }
        alarmed.clear()
      }, ALARM_DEBOUNCE_MS)
    }

    async function connect() {
      abort = new AbortController()
      let idle: ReturnType<typeof setTimeout> | undefined
      const alive = () => {
        clearTimeout(idle)
        idle = setTimeout(() => abort?.abort(), IDLE_LIMIT_MS)
      }
      try {
        const current = getStoredToken()
        if (current && isTokenExpired(current)) await ensureFreshAccessToken()
        alive()
        const response = await fetch(`${MCOLD_PROXY_PATH}/stream`, {
          headers: {
            authorization: `Bearer ${getStoredToken()}`,
            accept: 'text/event-stream',
          },
          signal: abort.signal,
        })
        // token ใหม่จะทำให้ effect นี้เริ่มรอบใหม่เอง
        if (response.status === 401) await refreshSession()
        if (!response.ok || !response.body) throw new Error('stream refused')

        attempt = 0
        setStatus('open')
        // ไม่มีการเก็บย้อนหลัง: อุดช่องว่างระหว่างหลุดด้วย REST
        queryClient.invalidateQueries({ queryKey: ['mcold'] })

        const push = createSseParser((frame) => {
          const sn = applyMcoldFrame(queryClient, frame)
          if (sn) queueAlarm(sn)
        })
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          alive()
          push(decoder.decode(value, { stream: true }))
        }
      } catch {
        // หลุด/ปฏิเสธ — ลองใหม่ด้านล่าง
      } finally {
        clearTimeout(idle)
      }
      if (cancelled) return
      setStatus('reconnecting')
      const base = Math.min(1000 * 2 ** attempt, MAX_RETRY_DELAY_MS)
      attempt += 1
      retry = setTimeout(connect, base * (0.8 + Math.random() * 0.4))
    }

    connect()

    return () => {
      cancelled = true
      clearTimeout(retry)
      clearTimeout(alarmTimer)
      abort?.abort()
    }
  }, [token, queryClient])

  return status
}
