import type { TlogRecord } from './schemas'

export interface RoutePoint {
  seq: number
  lat: number
  lng: number
  event: string
  timestamp: string | null
  temp: number | null
}

export interface RouteStop extends RoutePoint {
  /** ลำดับตำแหน่งตามการเดินทาง เริ่มที่ 1 */
  no: number
  alarm: string | null
}

const MAX_ROUTE_POINTS = 500
/** ใกล้กว่านี้ถือว่ายังอยู่ที่เดิม — กัน GPS แกว่งตอนจอดแล้วได้เลขใหม่ทุกจุด */
const SAME_PLACE_METERS = 50
const MAP_ALARM_EVENTS = ['ALARM_HIGH', 'ALARM_LOW']

/** เกณฑ์เดียวกับ `HasPosition` ของ foam — ตำแหน่ง `last` ยังแสดง เหมือนในแอป */
function toPoint(record: TlogRecord): RoutePoint | null {
  const { gnssstate, latitude: lat, longitude: lng } = record
  if (gnssstate === 'none' || lat == null || lng == null) return null
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  const { seq, event, timestamp, temp } = record
  return { seq, lat, lng, event, timestamp, temp }
}

/** เว้นระยะเท่ากัน คงจุดแรกและจุดสุดท้าย */
function thin(points: RoutePoint[], limit: number): RoutePoint[] {
  if (points.length <= limit) return points
  return Array.from(
    { length: limit },
    (_, i) => points[Math.floor((i * (points.length - 1)) / (limit - 1))],
  )
}

function metersBetween(a: RoutePoint, b: RoutePoint): number {
  const dLat = a.lat - b.lat
  const dLng = (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)
  return Math.hypot(dLat, dLng) * 111_320
}

/**
 * รวมจุดที่อยู่ที่เดิมติดกันเป็นตำแหน่งเดียว ถ้าช่วงนั้นมีแจ้งเตือน ใช้เวลาและ
 * อุณหภูมิของแจ้งเตือนแรก (ตำแหน่งยังเป็นจุดแรกที่มาถึง)
 */
function toStops(points: RoutePoint[]): RouteStop[] {
  const stops: RouteStop[] = []
  for (const point of points) {
    const alarm = MAP_ALARM_EVENTS.includes(point.event) ? point.event : null
    const last = stops[stops.length - 1]
    if (!last || metersBetween(last, point) > SAME_PLACE_METERS) {
      stops.push({ ...point, no: stops.length + 1, alarm })
    } else if (alarm && !last.alarm) {
      const { timestamp, temp } = point
      Object.assign(last, { alarm, timestamp, temp })
    }
  }
  return stops
}

/**
 * เลือกว่าจะวาดหมุดไหนเมื่อหมุดทับกัน (พิกัดเป็น pixel ของระดับซูมนั้น) จุดเริ่ม
 * จุดสุดท้าย และแจ้งเตือนต้องไม่หาย จึงรวมเข้าหมุดที่ทับ ส่วนจุดอื่นซ่อนได้
 */
export function groupStops(
  stops: RouteStop[],
  pixels: { x: number; y: number }[],
  minDistance: number,
): RouteStop[][] {
  const isKey = (i: number) =>
    i === 0 || i === stops.length - 1 || stops[i].alarm !== null
  const order = stops
    .map((_, i) => i)
    .sort((a, b) => Number(isKey(b)) - Number(isKey(a)) || a - b)
  const groups: { at: { x: number; y: number }; stops: RouteStop[] }[] = []
  for (const i of order) {
    const at = pixels[i]
    const hit = groups.find(
      (group) => Math.hypot(group.at.x - at.x, group.at.y - at.y) < minDistance,
    )
    if (!hit) groups.push({ at, stops: [stops[i]] })
    else if (isKey(i)) hit.stops.push(stops[i])
  }
  return groups.map((group) => group.stops.sort((a, b) => a.no - b.no))
}

export function toTripRoute(records: TlogRecord[]): {
  route: RoutePoint[]
  stops: RouteStop[]
} {
  const points = records
    .map(toPoint)
    .filter((point) => point !== null)
    .sort((a, b) => a.seq - b.seq)
  return {
    route: thin(points, MAX_ROUTE_POINTS),
    // คัดจากทุกจุด หมุดแจ้งเตือนต้องไม่หายเพราะการย่อเส้นทาง
    stops: toStops(points),
  }
}
