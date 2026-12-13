import type { McoldWifiInput } from './manage'
import type { McoldSettings } from './schemas'

export const CONFIG_LABELS: Record<string, string> = {
  upload_period_s: 'รอบการอัปโหลด (วินาที)',
  sample_period_s: 'รอบการวัด (วินาที)',
  alarm_dwell_s: 'หน่วงก่อนแจ้งเตือน (วินาที)',
  alarm_hyst_c10: 'ช่วงกันแกว่งแจ้งเตือน (0.1°C)',
  temp_adj_c100: 'ชดเชยอุณหภูมิ (0.01°C)',
}

export function isTripLocked(
  key: string,
  settings: McoldSettings,
  tripActive: boolean,
): boolean {
  return tripActive && settings.trip_locked.includes(key)
}

/**
 * ค่าจากฟอร์ม (สตริง) → เฉพาะ key ที่เปลี่ยน แก้ได้ และไม่ถูกล็อก ชนิดตามค่าที่
 * อุปกรณ์รายงาน คืน error เมื่อช่องตัวเลขไม่ใช่ตัวเลข
 */
export function configChanges(
  values: Record<string, string>,
  settings: McoldSettings,
  tripActive: boolean,
): { changes: Record<string, number | string | boolean>; invalid: string[] } {
  const changes: Record<string, number | string | boolean> = {}
  const invalid: string[] = []

  for (const key of settings.editable) {
    const raw = values[key]
    const current = settings.config[key]
    if (raw === undefined || isTripLocked(key, settings, tripActive)) continue
    if (raw === String(current ?? '')) continue

    if (typeof current === 'boolean') {
      changes[key] = raw === 'true'
    } else if (typeof current === 'string') {
      changes[key] = raw
    } else {
      // ยังไม่มีค่าเดิมก็ถือว่าเป็นตัวเลข: key ที่รู้จักเป็นตัวเลขทั้งหมด
      const number = Number(raw)
      if (raw.trim() === '' || !Number.isFinite(number)) invalid.push(key)
      else changes[key] = number
    }
  }
  return { changes, invalid }
}

const STATIC_FIELDS = ['ip', 'gateway', 'subnet', 'dns'] as const

export type WifiForm = Required<Omit<McoldWifiInput, 'slot'>> & {
  slot: string
}

export const EMPTY_WIFI: WifiForm = {
  ssid: '',
  pass: '',
  dhcp: true,
  slot: '',
  ip: '',
  gateway: '',
  subnet: '',
  dns: '',
}

export function toWifiInput(
  form: WifiForm,
): { input: McoldWifiInput } | { error: string } {
  if (!form.ssid.trim()) return { error: 'กรุณากรอกชื่อ Wi-Fi (SSID)' }
  const input: McoldWifiInput = {
    ssid: form.ssid,
    pass: form.pass,
    dhcp: form.dhcp,
  }
  if (form.slot) input.slot = Number(form.slot)
  if (!form.dhcp) {
    for (const key of STATIC_FIELDS) {
      if (!form[key].trim()) {
        return { error: 'IP แบบกำหนดเองต้องกรอก IP, gateway, subnet และ DNS' }
      }
      input[key] = form[key].trim()
    }
  }
  return { input }
}
