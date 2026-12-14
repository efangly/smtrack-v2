import { z } from 'zod'

import { ApiError } from '@/lib/apiClient'

import { legacyApiClient } from './client'
import { assertLegacyWritable } from './writes'

const LegacyLogSchema = z.object({
  createdAt: z.string(),
  tempValue: z.number(),
  /** true = ประตูเปิด */
  door: z.boolean(),
  /** true = เสียบปลั๊กอยู่ */
  plugin: z.boolean(),
  internet: z.boolean(),
  probe: z.string().nullish(),
})
export type LegacyLog = z.infer<typeof LegacyLogSchema>

// `GET /device` ส่ง `token` ของอุปกรณ์มาด้วย — ไม่ประกาศใน schema จึงถูกตัดทิ้ง
// ตั้งแต่ parse ไม่เข้า cache และไม่ถึง UI
const LegacyDeviceSchema = z.object({
  id: z.string(),
  sn: z.string(),
  name: z.string(),
  ward: z.string(),
  wardName: z.string().nullish(),
  hospital: z.string(),
  hospitalName: z.string().nullish(),
  minTemp: z.number(),
  maxTemp: z.number(),
  adjTemp: z.number(),
  record: z.number(),
  serial: z.string().nullish(),
  online: z.boolean().nullish(),
  /** log ล่าสุดหนึ่งแถว (หรือว่าง) */
  log: z.array(LegacyLogSchema),
})
export type LegacyDevice = z.infer<typeof LegacyDeviceSchema>

const LegacyDevicePageSchema = z.object({
  total: z.number(),
  devices: z.array(LegacyDeviceSchema),
})
export type LegacyDevicePage = z.infer<typeof LegacyDevicePageSchema>

export type LegacyDeviceQuery = {
  filter?: string
  /** id ของวอร์ดหรือโรงพยาบาล — server AND กับสิทธิ์ของผู้ใช้ */
  ward?: string
  page: number
  perpage: number
}

export async function getLegacyDevices(
  params: LegacyDeviceQuery,
): Promise<LegacyDevicePage> {
  const { data } = await legacyApiClient.get('/device', { params })
  return LegacyDevicePageSchema.parse(data)
}

const ALL_PAGE = 100
const ALL_MAX_PAGES = 20

/** ทุกเครื่องที่เห็นได้ สำหรับหน้าภาพรวม — `truncated` เมื่อเกินเพดานหน้า */
export async function getAllLegacyDevices(): Promise<{
  devices: LegacyDevice[]
  truncated: boolean
}> {
  const devices: LegacyDevice[] = []
  let total = 0
  for (let page = 1; page <= ALL_MAX_PAGES; page += 1) {
    const result = await getLegacyDevices({ page, perpage: ALL_PAGE })
    devices.push(...result.devices)
    total = result.total
    if (result.devices.length === 0 || devices.length >= total) break
  }
  return { devices, truncated: devices.length < total }
}

// ไม่ใช้ `GET /device/:sn` เพราะคืน log ทั้งหมดของเครื่อง (หลักหมื่นแถว) — ค้นด้วย sn
// แล้วเลือกตัวที่ตรงเป๊ะแทน จะได้ log ล่าสุดแถวเดียว
export async function getLegacyDevice(sn: string): Promise<LegacyDevice> {
  const { devices } = await getLegacyDevices({
    filter: sn,
    page: 1,
    perpage: 100,
  })
  const device = devices.find((item) => item.sn === sn)
  if (!device) throw new ApiError('ไม่พบอุปกรณ์นี้', 404)
  return device
}

export type LegacyDeviceFields = {
  name: string
  hospital: string
  hospitalName: string
  ward: string
  wardName: string
  minTemp: number
  maxTemp: number
  adjTemp: number
  record: number
}

// server ตอบ device พร้อม `token` กลับมา — ทิ้งทั้ง response ไม่เก็บและไม่ส่งต่อ
export async function createLegacyDevice(
  input: LegacyDeviceFields & { sn: string },
): Promise<void> {
  assertLegacyWritable()
  await legacyApiClient.post('/device', input)
}

export async function updateLegacyDevice(
  sn: string,
  changes: Partial<LegacyDeviceFields>,
): Promise<void> {
  assertLegacyWritable()
  await legacyApiClient.put(`/device/${encodeURIComponent(sn)}`, changes)
}

export async function deleteLegacyDevice(sn: string): Promise<void> {
  assertLegacyWritable()
  await legacyApiClient.delete(`/device/${encodeURIComponent(sn)}`)
}
