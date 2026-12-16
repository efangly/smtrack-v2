import { z } from 'zod'

import { tlogApiClient } from './client'
import {
  TlogDeviceSchema,
  TlogRecordSchema,
  TlogTripSchema,
  type TlogDevice,
  type TlogRecord,
  type TlogTrip,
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
    const { data } = await tlogApiClient.get(path, {
      params: { limit: PAGE, offset: page * PAGE },
    })
    const chunk = z.array(schema).parse(data)
    rows.push(...chunk)
    if (chunk.length < PAGE) break
  }
  return rows
}

const encode = encodeURIComponent

export function getTlogDevices(): Promise<TlogDevice[]> {
  return getAllPages('/devices', TlogDeviceSchema)
}

export async function getTlogDevice(sn: string): Promise<TlogDevice> {
  const { data } = await tlogApiClient.get(`/devices/${encode(sn)}`)
  return TlogDeviceSchema.parse(data)
}

/** ใหม่ → เก่า */
export async function getTlogTrips(
  sn: string,
  params: { limit: number; offset: number },
): Promise<TlogTrip[]> {
  const { data } = await tlogApiClient.get(`/devices/${encode(sn)}/trips`, {
    params,
  })
  return z.array(TlogTripSchema).parse(data)
}

export async function getTlogTrip(id: string): Promise<TlogTrip> {
  const { data } = await tlogApiClient.get(`/trips/${encode(id)}`)
  return TlogTripSchema.parse(data)
}

export function getTlogTripRecords(id: string): Promise<TlogRecord[]> {
  return getAllPages(`/trips/${encode(id)}/records`, TlogRecordSchema)
}

/** ชุด alarm ตามค่าเริ่มต้นของ server เรียงเก่า → ใหม่ */
export function getTlogEvents(sn: string): Promise<TlogRecord[]> {
  return getAllPages(`/devices/${encode(sn)}/events`, TlogRecordSchema)
}
