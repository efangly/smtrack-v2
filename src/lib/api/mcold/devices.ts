import { z } from 'zod'

import { mcoldApiClient } from './client'
import {
  McoldDeviceSchema,
  McoldRecordSchema,
  McoldTripSchema,
  type McoldDevice,
  type McoldRecord,
  type McoldTrip,
} from './schemas'

const PAGE = 1000
// กันวนไม่จบถ้า server ไม่เลื่อน offset
const MAX_PAGES = 20

/** foam ไม่บอก `total` และเรียง records/events จากเก่าไปใหม่ จึงต้องดึงจนหมด */
export async function getAllPages<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const rows: T[] = []
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data } = await mcoldApiClient.get(path, {
      params: { limit: PAGE, offset: page * PAGE },
    })
    const chunk = z.array(schema).parse(data)
    rows.push(...chunk)
    if (chunk.length < PAGE) break
  }
  return rows
}

const encode = encodeURIComponent

export function getMcoldDevices(): Promise<McoldDevice[]> {
  return getAllPages('/devices', McoldDeviceSchema)
}

export async function getMcoldDevice(sn: string): Promise<McoldDevice> {
  const { data } = await mcoldApiClient.get(`/devices/${encode(sn)}`)
  return McoldDeviceSchema.parse(data)
}

/** ใหม่ → เก่า */
export async function getMcoldTrips(
  sn: string,
  params: { limit: number; offset: number },
): Promise<McoldTrip[]> {
  const { data } = await mcoldApiClient.get(`/devices/${encode(sn)}/trips`, {
    params,
  })
  return z.array(McoldTripSchema).parse(data)
}

export async function getMcoldTrip(id: string): Promise<McoldTrip> {
  const { data } = await mcoldApiClient.get(`/trips/${encode(id)}`)
  return McoldTripSchema.parse(data)
}

export function getMcoldTripRecords(id: string): Promise<McoldRecord[]> {
  return getAllPages(`/trips/${encode(id)}/records`, McoldRecordSchema)
}

/** ชุด alarm ตามค่าเริ่มต้นของ server เรียงเก่า → ใหม่ */
export function getMcoldEvents(sn: string): Promise<McoldRecord[]> {
  return getAllPages(`/devices/${encode(sn)}/events`, McoldRecordSchema)
}
