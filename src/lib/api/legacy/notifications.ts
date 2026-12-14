import { z } from 'zod'

import { legacyApiClient } from './client'

const LegacyAlertSchema = z.object({
  mcuId: z.string(),
  message: z.string().nullish(),
  probe: z.string().nullish(),
  createdAt: z.string(),
  device: z
    .object({
      name: z.string(),
      wardName: z.string().nullish(),
      hospitalName: z.string().nullish(),
    })
    .nullish(),
})
export type LegacyAlert = z.infer<typeof LegacyAlertSchema>

const LegacyAlertsSchema = z.array(LegacyAlertSchema)

/** 99 รายการล่าสุดของเครื่องเดียว */
export async function getLegacyDeviceAlerts(
  sn: string,
): Promise<LegacyAlert[]> {
  const { data } = await legacyApiClient.get('/mobile', {
    params: { device: sn },
  })
  return LegacyAlertsSchema.parse(data)
}

/** เพดานของ server — ได้ครบจำนวนนี้แปลว่ารายการเก่ากว่าถูกตัด */
export const LEGACY_ALERT_HISTORY_LIMIT = 1000

/** ทุกเครื่องที่เห็นได้: ของวันที่ `YYYY-MM-DD` หรือ 24 ชั่วโมงล่าสุดถ้าไม่ระบุ */
export async function getLegacyAlertHistory(
  date?: string,
): Promise<LegacyAlert[]> {
  const { data } = await legacyApiClient.get('/templog/history/notification', {
    params: date ? { filter: date } : {},
  })
  return LegacyAlertsSchema.parse(data)
}
