import { z } from 'zod'

import { legacyApiClient } from './client'

const LegacyGraphSchema = z.array(
  z.object({
    time: z.string(),
    temp: z.number().nullable(),
    probe: z.string().nullish(),
  }),
)
export type LegacyGraphPoint = z.infer<typeof LegacyGraphSchema>[number]

/** `filter` = `day` | `week` | `month` หรือ `YYYY-MM-DD,YYYY-MM-DD` */
export async function getLegacyGraph(
  sn: string,
  filter: string,
): Promise<LegacyGraphPoint[]> {
  const { data } = await legacyApiClient.get('/graph', {
    params: { sn, filter },
  })
  return LegacyGraphSchema.parse(data)
}

export function probeName(point: LegacyGraphPoint): string {
  return point.probe || '-'
}

/** ชื่อโพรบทั้งหมดในข้อมูลชุดนี้ เรียงคงที่ เพื่อให้สีของแต่ละโพรบไม่สลับตอน refetch */
export function probeNames(points: LegacyGraphPoint[]): string[] {
  return [...new Set(points.map(probeName))].sort()
}

/**
 * รวมจุดของทุกโพรบเป็นแถวตามเวลา — ค่าของโพรบลำดับที่ i อยู่ที่ key `p{i}`
 * (ไม่ใช้ชื่อโพรบเป็น key เพราะ recharts ตีความจุดในชื่อเป็น path)
 */
export function toProbeRows(
  points: LegacyGraphPoint[],
  probes: string[],
): Array<Record<string, number | null>> {
  const rows = new Map<number, Record<string, number | null>>()
  for (const point of points) {
    const index = probes.indexOf(probeName(point))
    if (index < 0) continue
    const time = Date.parse(point.time)
    const row = rows.get(time) ?? { time }
    row[`p${index}`] = point.temp
    rows.set(time, row)
  }
  return [...rows.values()].sort((a, b) => Number(a.time) - Number(b.time))
}
