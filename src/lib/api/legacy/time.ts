// `createdAt` ของ legacy เก็บ **เวลาไทยที่ติดป้ายเป็น UTC** (14:00 น. ไทย ส่งมาเป็น
// `14:00:00Z`) ตามระบบเดิม ห้ามใช้ formatter กลางของแอปกับค่าเหล่านี้ เพราะจะบวก
// 7 ชั่วโมงซ้ำ — ดู wiki `legacy/overview.md`

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

// timeZone 'UTC' = แสดงตัวเลขตามที่เก็บ ซึ่งคือเวลาไทยอยู่แล้ว ไม่ขึ้นกับโซนของเครื่องผู้ดู
const DATE_TIME = new Intl.DateTimeFormat('th-TH', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'UTC',
})
const TIME_TICK = new Intl.DateTimeFormat('th-TH', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})
const DAY_TICK = new Intl.DateTimeFormat('th-TH', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'UTC',
})

/** เวลาจริง (instant) ของค่าจาก legacy — ใช้เมื่อต้องเทียบกับ "ตอนนี้" */
export function legacyInstant(value: string): Date {
  return new Date(Date.parse(value) - BANGKOK_OFFSET_MS)
}

export function formatLegacyDateTime(value: string | number): string {
  return DATE_TIME.format(new Date(value))
}

/** label แกนเวลาของกราฟ — ช่วงเกิน 2 วันแสดงเป็นวันที่ */
export function formatLegacyTick(value: number, spanMs: number): string {
  return (spanMs > 2 * DAY_MS ? DAY_TICK : TIME_TICK).format(new Date(value))
}
