import { z } from 'zod'

import { toFormData } from '@/lib/api/formData'
import { ApiError } from '@/lib/apiClient'

import { tlogApiClient } from './client'
import { getAllPages } from './devices'
import {
  TlogConfigRevisionSchema,
  TlogConfigViewSchema,
  TlogFirmwareSchema,
  TlogOtaJobSchema,
  type TlogConfigRevision,
  type TlogConfigView,
  type TlogFirmware,
  type TlogOtaJob,
} from './schemas'

const encode = encodeURIComponent

// foam ปฏิเสธ field ที่ไม่รู้จัก (400) จึงส่งเฉพาะที่ประกาศไว้
export interface TlogDeviceFields {
  name: string
  location: string
  department_id: string
}

export async function registerTlogDevice(
  input: TlogDeviceFields & { sn: string },
): Promise<void> {
  await tlogApiClient.post('/devices', input)
}

export async function updateTlogDevice(
  sn: string,
  changes: Partial<TlogDeviceFields>,
): Promise<void> {
  await tlogApiClient.patch(`/devices/${encode(sn)}`, changes)
}

export async function deleteTlogDevice(sn: string): Promise<void> {
  await tlogApiClient.delete(`/devices/${encode(sn)}`)
}

export async function getTlogConfig(sn: string): Promise<TlogConfigView> {
  const { data } = await tlogApiClient.get(`/devices/${encode(sn)}/config`)
  return TlogConfigViewSchema.parse(data)
}

export async function getTlogConfigHistory(
  sn: string,
): Promise<TlogConfigRevision[]> {
  const { data } = await tlogApiClient.get(
    `/devices/${encode(sn)}/config/history`,
    { params: { limit: 20 } },
  )
  return z.array(TlogConfigRevisionSchema).parse(data)
}

export interface TlogWifiInput {
  ssid: string
  pass: string
  dhcp: boolean
  slot?: number
  ip?: string
  gateway?: string
  subnet?: string
  dns?: string
}

export interface TlogConfigPush {
  config?: Record<string, number | string | boolean>
  wifi?: { add?: TlogWifiInput[]; del?: number[] }
}

/** ตอบ 202 = ส่งเข้า broker แล้ว ยังไม่ได้แปลว่าอุปกรณ์ใช้แล้ว */
export async function pushTlogConfig(
  sn: string,
  body: TlogConfigPush,
): Promise<void> {
  await tlogApiClient.post(`/devices/${encode(sn)}/config`, body)
}

export function getTlogFirmwares(): Promise<TlogFirmware[]> {
  return getAllPages('/firmwares', TlogFirmwareSchema)
}

/** foam เก็บไฟล์ขึ้น storage คิด sha256 และลงทะเบียนให้ในคำขอเดียว (SUPER) */
export async function uploadTlogFirmware(input: {
  file: File
  version: string
  sn?: string
}): Promise<void> {
  await tlogApiClient.post('/firmwares/upload', toFormData(input))
}

export async function deleteTlogFirmware(id: number): Promise<void> {
  await tlogApiClient.delete(`/firmwares/${id}`)
}

/** ให้กล่องกลับไปใช้รุ่นทั่วไป */
export async function clearTlogHotfix(sn: string): Promise<void> {
  await tlogApiClient.delete(`/devices/${encode(sn)}/firmware/hotfix`)
}

/** `null` = ยังไม่เคยสั่ง OTA (server ตอบ 404) */
export async function getTlogOta(sn: string): Promise<TlogOtaJob | null> {
  try {
    const { data } = await tlogApiClient.get(`/devices/${encode(sn)}/ota`)
    return TlogOtaJobSchema.parse(data)
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null
    throw error
  }
}

export async function startTlogOta(
  sn: string,
  firmwareId: number,
): Promise<void> {
  await tlogApiClient.post(`/devices/${encode(sn)}/ota`, {
    firmware_id: firmwareId,
  })
}
