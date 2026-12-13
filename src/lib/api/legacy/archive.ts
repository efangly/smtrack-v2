import { z } from 'zod'

import { isMonthString } from '@/lib/utils'

import { legacyApiClient } from './client'
import { assertLegacyWritable } from './writes'

const ArchiveMonthSchema = z.object({
  month: z.string(),
  sizeBytes: z.number(),
  restored: z.boolean(),
})
export type LegacyArchiveMonth = z.infer<typeof ArchiveMonthSchema>

export async function getLegacyArchiveMonths(): Promise<LegacyArchiveMonth[]> {
  const { data } = await legacyApiClient.get('/backup/months')
  return z.array(ArchiveMonthSchema).parse(data)
}

/** เดือนปัจจุบันตามเวลาไทย รูปแบบ `YYYY-MM` — เดือนของ archive แบ่งตามเวลาไทย */
export function currentBangkokMonth(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Bangkok',
  }).format(now)
}

/**
 * เหตุผลที่ export เดือนนี้ไม่ได้ หรือ `null` ถ้าได้
 *
 * export เดือนที่มีไฟล์แล้วจะ **เขียนทับ**: server กันเฉพาะกรณีตารางว่างสนิท เดือนที่
 * retention ลบไปบางส่วนจะได้ไฟล์ที่ข้อมูลไม่ครบทับของเดิม จึงห้ามทุกเดือนที่มีไฟล์แล้ว
 */
export function exportBlocker(
  month: string,
  archived: LegacyArchiveMonth[],
  now = new Date(),
): string | null {
  if (!isMonthString(month)) return 'เลือกเดือน'
  if (month >= currentBangkokMonth(now)) return 'export ได้เฉพาะเดือนที่จบแล้ว'
  if (archived.some((item) => item.month === month)) {
    return 'เดือนนี้มีไฟล์ archive แล้ว export ซ้ำจะเขียนทับ'
  }
  return null
}

export async function exportLegacyMonth(
  month: string,
): Promise<{ month: string; rowCount: number }> {
  assertLegacyWritable()
  const { data } = await legacyApiClient.post(`/backup/exports/${month}`)
  return z.object({ month: z.string(), rowCount: z.number() }).parse(data)
}

export async function restoreLegacyMonth(month: string): Promise<void> {
  assertLegacyWritable()
  await legacyApiClient.post(`/backup/restores/${month}`)
}

export async function removeLegacyRestore(month: string): Promise<void> {
  assertLegacyWritable()
  await legacyApiClient.delete(`/backup/restores/${month}`)
}
