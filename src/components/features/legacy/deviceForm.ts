import type { LegacyDevice, LegacyDeviceFields } from '@/lib/api/legacy/devices'
import type { Tenant } from '@/lib/api/tenants'

export interface LegacyDeviceFormValues {
  sn: string
  name: string
  hospital: string
  ward: string
  minTemp: number
  maxTemp: number
  adjTemp: number
  record: number
}

export function toFormValues(device?: LegacyDevice): LegacyDeviceFormValues {
  return {
    sn: device?.sn ?? '',
    name: device?.name ?? '',
    hospital: device?.hospital ?? '',
    ward: device?.ward ?? '',
    minTemp: device?.minTemp ?? 0,
    maxTemp: device?.maxTemp ?? 0,
    adjTemp: device?.adjTemp ?? 0,
    record: device?.record ?? 0,
  }
}

/** legacy เก็บชื่อโรงพยาบาล/วอร์ดไว้บนอุปกรณ์เอง ต้องส่งคู่กับ id เสมอ */
function placeNames(
  values: LegacyDeviceFormValues,
  tenant: Tenant | undefined,
) {
  return {
    hospital: values.hospital,
    hospitalName: tenant?.name ?? '',
    ward: values.ward,
    wardName:
      tenant?.departments?.find((item) => item.id === values.ward)?.name ?? '',
  }
}

export function toCreateInput(
  values: LegacyDeviceFormValues,
  tenant: Tenant | undefined,
): LegacyDeviceFields & { sn: string } {
  return {
    sn: values.sn.trim(),
    name: values.name.trim(),
    ...placeNames(values, tenant),
    minTemp: values.minTemp,
    maxTemp: values.maxTemp,
    adjTemp: values.adjTemp,
    record: values.record,
  }
}

/** ส่งเฉพาะ field ที่เปลี่ยน — ไม่แตะสังกัดเดิมถ้าผู้ใช้ไม่ได้เลือกใหม่ */
export function toChanges(
  values: LegacyDeviceFormValues,
  device: LegacyDevice,
  tenant: Tenant | undefined,
): Partial<LegacyDeviceFields> {
  const changes: Partial<LegacyDeviceFields> = {}
  if (values.name.trim() !== device.name) changes.name = values.name.trim()
  for (const key of ['minTemp', 'maxTemp', 'adjTemp', 'record'] as const) {
    if (values[key] !== device[key]) changes[key] = values[key]
  }
  if (values.hospital !== device.hospital || values.ward !== device.ward) {
    Object.assign(changes, placeNames(values, tenant))
  }
  return changes
}
