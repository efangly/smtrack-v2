import type { McoldRecord } from './schemas'

export interface TripPoint {
  x: number
  temp: number
  event: string
}

export const ALARM_EVENTS = ['ALARM_HIGH', 'ALARM_LOW', 'ALARM_PROBE']

/**
 * จุดสำหรับกราฟ: ข้าม `temp = null` ใช้เวลาเป็นแกน x ถ้าทุกแถวมีเวลา ไม่งั้นใช้
 * `seq` ทั้งกราฟ (อุปกรณ์ไม่รู้เวลา เอามาปนกันแล้วลำดับจะผิด)
 */
export function toTripPoints(records: McoldRecord[]): {
  points: TripPoint[]
  byTime: boolean
} {
  const byTime = records.every((record) => record.timestamp !== null)
  const points = records
    .filter((record) => record.temp !== null)
    .map((record) => ({
      x: byTime ? Date.parse(record.timestamp as string) : record.seq,
      temp: record.temp as number,
      event: record.event,
    }))
    .sort((a, b) => a.x - b.x)
  return { points, byTime }
}

/**
 * ลดจุดโดยเก็บค่าต่ำสุด/สูงสุดของแต่ละช่วงและจุด alarm ไว้ — ค่าที่หลุดเกณฑ์ต้องไม่
 * หายจากกราฟเพราะการย่อ
 */
export function downsample(points: TripPoint[], maxBuckets = 300): TripPoint[] {
  if (points.length <= maxBuckets * 2) return points
  const size = points.length / maxBuckets
  const keep = new Set<TripPoint>([points[0], points[points.length - 1]])
  for (let bucket = 0; bucket < maxBuckets; bucket += 1) {
    const slice = points.slice(
      Math.floor(bucket * size),
      Math.floor((bucket + 1) * size),
    )
    if (slice.length === 0) continue
    keep.add(slice.reduce((a, b) => (b.temp < a.temp ? b : a)))
    keep.add(slice.reduce((a, b) => (b.temp > a.temp ? b : a)))
  }
  return points.filter(
    (point) => keep.has(point) || ALARM_EVENTS.includes(point.event),
  )
}
