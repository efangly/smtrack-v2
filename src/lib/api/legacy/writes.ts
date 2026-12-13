/**
 * การเขียนไป legacy ปิดเป็นค่าเริ่มต้นจนกว่าจะ cutover: ระหว่างนี้ sync จากระบบเก่า
 * ทับและลบข้อมูลฝั่งใหม่ (ดู wiki `legacy/data-sync.md`) — เป็น build-time env
 */
export function legacyWritesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_LEGACY_WRITES_ENABLED === 'true'
}

export const LEGACY_WRITES_DISABLED_MESSAGE =
  'การแก้ไขข้อมูลรุ่นเดิมปิดอยู่จนกว่าจะย้ายระบบเสร็จ'

/** ด่านสุดท้ายก่อนยิง request — ปุ่มที่ disabled อย่างเดียวไม่พอ */
export function assertLegacyWritable(): void {
  if (!legacyWritesEnabled()) throw new Error(LEGACY_WRITES_DISABLED_MESSAGE)
}
