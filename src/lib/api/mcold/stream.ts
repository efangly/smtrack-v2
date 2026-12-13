import { z } from 'zod'
import type { QueryClient } from '@tanstack/react-query'

import { McoldStatusSchema, type McoldDevice } from './schemas'
import type { SseFrame } from './sse'

const FrameSchema = z.object({
  sn: z.string(),
  time: z.string(),
  payload: z.unknown(),
})
const OnlineSchema = z.object({ online: z.boolean() })

function patchDevice(
  queryClient: QueryClient,
  sn: string,
  patch: Partial<McoldDevice>,
) {
  queryClient.setQueryData<McoldDevice[]>(['mcold', 'devices'], (devices) =>
    devices?.map((item) => (item.sn === sn ? { ...item, ...patch } : item)),
  )
  queryClient.setQueryData<McoldDevice>(['mcold', 'device', sn], (device) =>
    device ? { ...device, ...patch } : device,
  )
}

/**
 * นำ event จาก stream ไปแก้ cache คืน `sn` ถ้าเป็น `alarm` เพื่อให้ผู้เรียก debounce
 * การ refetch เอง (alarm มาเป็นชุดใหญ่ตอน trip เข้า)
 */
export function applyMcoldFrame(
  queryClient: QueryClient,
  frame: SseFrame,
): string | null {
  let json: unknown
  try {
    json = JSON.parse(frame.data)
  } catch {
    return null
  }
  const parsed = FrameSchema.safeParse(json)
  if (!parsed.success) return null
  const { sn, time, payload } = parsed.data

  if (frame.event === 'status') {
    const status = McoldStatusSchema.safeParse(payload)
    if (status.success) {
      patchDevice(queryClient, sn, {
        last_status: status.data,
        last_seen_at: time,
      })
    }
  } else if (frame.event === 'online') {
    const online = OnlineSchema.safeParse(payload)
    if (online.success) {
      patchDevice(queryClient, sn, {
        online: online.data.online,
        last_online_at: time,
      })
    }
  } else if (frame.event === 'alarm') {
    return sn
  }
  return null
}
