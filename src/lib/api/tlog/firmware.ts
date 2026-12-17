import type { TlogFirmware } from './schemas'

/** `mCOLD_0.7.0-dev.75.bin` → `0.7.0-dev.75`, ชื่อแบบอื่นให้กรอกเอง */
export function versionFromFilename(name: string): string {
  return /^[^_]+_(\d.*)\.bin$/i.exec(name)?.[1] ?? ''
}

/** รุ่นที่สั่ง OTA ให้กล่องนี้ได้: รุ่นทั่วไปกับ hotfix ของกล่องเอง ที่ยังไม่ยกเลิก */
export function firmwaresFor(
  sn: string,
  firmwares: TlogFirmware[],
): TlogFirmware[] {
  return firmwares.filter(
    (item) => !item.retired && (!item.sn || item.sn === sn),
  )
}
