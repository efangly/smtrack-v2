import { z } from 'zod'

import { ApiError } from '@/lib/apiClient'

import { mcoldApiClient } from './client'
import { getAllPages } from './devices'
import {
  McoldConfigRevisionSchema,
  McoldConfigViewSchema,
  McoldFirmwareSchema,
  McoldOtaJobSchema,
  type McoldConfigRevision,
  type McoldConfigView,
  type McoldFirmware,
  type McoldOtaJob,
} from './schemas'

const encode = encodeURIComponent

// foam ปฏิเสธ field ที่ไม่รู้จัก (400) จึงส่งเฉพาะที่ประกาศไว้
export interface McoldDeviceFields {
  name: string
  location: string
  department_id: string
}

export async function registerMcoldDevice(
  input: McoldDeviceFields & { sn: string },
): Promise<void> {
  await mcoldApiClient.post('/devices', input)
}

export async function updateMcoldDevice(
  sn: string,
  changes: Partial<McoldDeviceFields>,
): Promise<void> {
  await mcoldApiClient.patch(`/devices/${encode(sn)}`, changes)
}

export async function deleteMcoldDevice(sn: string): Promise<void> {
  await mcoldApiClient.delete(`/devices/${encode(sn)}`)
}

export async function getMcoldConfig(sn: string): Promise<McoldConfigView> {
  const { data } = await mcoldApiClient.get(`/devices/${encode(sn)}/config`)
  return McoldConfigViewSchema.parse(data)
}

export async function getMcoldConfigHistory(
  sn: string,
): Promise<McoldConfigRevision[]> {
  const { data } = await mcoldApiClient.get(
    `/devices/${encode(sn)}/config/history`,
    { params: { limit: 20 } },
  )
  return z.array(McoldConfigRevisionSchema).parse(data)
}

export interface McoldWifiInput {
  ssid: string
  pass: string
  dhcp: boolean
  slot?: number
  ip?: string
  gateway?: string
  subnet?: string
  dns?: string
}

export interface McoldConfigPush {
  config?: Record<string, number | string | boolean>
  wifi?: { add?: McoldWifiInput[]; del?: number[] }
}

/** ตอบ 202 = ส่งเข้า broker แล้ว ยังไม่ได้แปลว่าอุปกรณ์ใช้แล้ว */
export async function pushMcoldConfig(
  sn: string,
  body: McoldConfigPush,
): Promise<void> {
  await mcoldApiClient.post(`/devices/${encode(sn)}/config`, body)
}

export function getMcoldFirmwares(): Promise<McoldFirmware[]> {
  return getAllPages('/firmwares', McoldFirmwareSchema)
}

export async function createMcoldFirmware(input: {
  filename: string
  version: string
  sha256: string
}): Promise<void> {
  await mcoldApiClient.post('/firmwares', input)
}

/** `null` = ยังไม่เคยสั่ง OTA (server ตอบ 404) */
export async function getMcoldOta(sn: string): Promise<McoldOtaJob | null> {
  try {
    const { data } = await mcoldApiClient.get(`/devices/${encode(sn)}/ota`)
    return McoldOtaJobSchema.parse(data)
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null
    throw error
  }
}

export async function startMcoldOta(
  sn: string,
  firmwareId: number,
): Promise<void> {
  await mcoldApiClient.post(`/devices/${encode(sn)}/ota`, {
    firmware_id: firmwareId,
  })
}
