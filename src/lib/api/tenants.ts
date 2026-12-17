import { z } from 'zod'

import { authApiClient } from '@/lib/apiClient'
import { hasFile, toFormData } from '@/lib/api/formData'
import type { ProductId } from '@/lib/products'

/** คำเรียก tenant/department ของแต่ละ kind เช่น `labels.department.th` = "วอร์ด" */
export const LabelsSchema = z.record(
  z.string(),
  z.record(z.string(), z.string()),
)
export type Labels = z.infer<typeof LabelsSchema>

export const DepartmentSchema = z.object({
  id: z.string(),
  seq: z.number(),
  tenantId: z.string(),
  name: z.string(),
})
export type Department = z.infer<typeof DepartmentSchema>

// เฉพาะ field ของ `GET /auth/tenant` ที่ dashboard ใช้ — `departments` มีเฉพาะที่ผู้เรียกเห็นได้
export const TenantSchema = z.object({
  id: z.string(),
  seq: z.number(),
  name: z.string(),
  kind: z.string(),
  pic: z.string().nullable(),
  labels: LabelsSchema.nullish(),
  /** product ที่เปิดใช้ — ไม่มีเมื่อ auth service เป็นรุ่นก่อนมี field นี้ */
  products: z.array(z.string()).optional(),
  address: z.string().nullish(),
  tel: z.string().nullish(),
  contactName: z.string().nullish(),
  contactTel: z.string().nullish(),
  latitude: z.string().nullish(),
  longitude: z.string().nullish(),
  departments: z.array(DepartmentSchema).nullish(),
})
export type Tenant = z.infer<typeof TenantSchema>

export async function getTenants(): Promise<Tenant[]> {
  const { data } = await authApiClient.get('/tenant')
  return z.array(TenantSchema).parse(data)
}

export const TENANT_KIND_LABELS = {
  HOSPITAL: 'โรงพยาบาล',
  CLINIC: 'คลินิก',
  PHARMACY: 'ร้านขายยา',
  LAB: 'แล็บ',
  FACTORY: 'โรงงาน',
  OTHER: 'อื่นๆ',
} as const
export type TenantKind = keyof typeof TENANT_KIND_LABELS

export function tenantKindLabel(kind: string): string {
  return TENANT_KIND_LABELS[kind as TenantKind] ?? kind
}

export type TenantInput = {
  name?: string
  kind?: string
  address?: string
  tel?: string
  contactName?: string
  contactTel?: string
  latitude?: string
  longitude?: string
  /** รูปของ tenant — ส่งเป็น multipart field `image` */
  image?: File
}

export async function createTenant(dto: TenantInput): Promise<Tenant> {
  const { data } = await authApiClient.post(
    '/tenant',
    hasFile(dto) ? toFormData(dto) : dto,
  )
  return TenantSchema.parse(data)
}

export async function updateTenant(
  id: string,
  dto: TenantInput,
): Promise<Tenant> {
  const { data } = await authApiClient.put(
    `/tenant/${encodeURIComponent(id)}`,
    hasFile(dto) ? toFormData(dto) : dto,
  )
  return TenantSchema.parse(data)
}

/** server ปฏิเสธถ้า tenant ยังมีผู้ใช้หรือ department อยู่ */
export async function deleteTenant(id: string): Promise<void> {
  await authApiClient.delete(`/tenant/${encodeURIComponent(id)}`)
}

export type LabelKey = 'tenant' | 'department'
type LabelSource = { labels?: Labels | null; kind?: string }

const DEPARTMENT_DEFAULT = { th: 'แผนก', en: 'Department' }

/** ค่าเริ่มต้นของ label ตาม kind — ต้องตรงกับ auth service (wiki `tenant-admin.md`) */
export const DEFAULT_LABELS_BY_KIND: Record<
  TenantKind,
  Record<LabelKey, { th: string; en: string }>
> = {
  HOSPITAL: {
    tenant: { th: 'โรงพยาบาล', en: 'Hospital' },
    department: { th: 'วอร์ด', en: 'Ward' },
  },
  LAB: {
    tenant: { th: 'ห้องปฏิบัติการ', en: 'Laboratory' },
    department: DEPARTMENT_DEFAULT,
  },
  FACTORY: {
    tenant: { th: 'โรงงาน', en: 'Factory' },
    department: DEPARTMENT_DEFAULT,
  },
  CLINIC: {
    tenant: { th: 'คลินิก', en: 'Clinic' },
    department: DEPARTMENT_DEFAULT,
  },
  PHARMACY: {
    tenant: { th: 'ร้านยา', en: 'Pharmacy' },
    department: DEPARTMENT_DEFAULT,
  },
  OTHER: {
    tenant: { th: 'องค์กร', en: 'Organisation' },
    department: DEPARTMENT_DEFAULT,
  },
}

/** คำกลาง ใช้เมื่อไม่รู้ tenant หรือ tenant ที่เห็นเรียกไม่เหมือนกัน */
export const NEUTRAL_LABELS: Record<LabelKey, string> = {
  tenant: 'องค์กร',
  department: 'แผนก',
}

function kindDefaults(kind: string) {
  return (
    DEFAULT_LABELS_BY_KIND[kind as TenantKind] ?? DEFAULT_LABELS_BY_KIND.OTHER
  )
}

export function tenantLabel(
  tenant: LabelSource | null | undefined,
  key: LabelKey,
): string {
  const label = tenant?.labels?.[key]
  const fallback = tenant?.kind
    ? kindDefaults(tenant.kind)[key].th
    : NEUTRAL_LABELS[key]
  return label?.th ?? label?.en ?? fallback
}

/** คำที่ใช้ได้กับทุก tenant ในรายการ */
export function commonLabel(tenants: LabelSource[], key: LabelKey): string {
  const words = new Set(tenants.map((tenant) => tenantLabel(tenant, key)))
  const [word] = words
  return words.size === 1 ? word : NEUTRAL_LABELS[key]
}

export type LabelDraft = Record<LabelKey, { th: string; en: string }>

/** ค่าในฟอร์ม — ช่องที่เท่าค่าเริ่มต้นของ kind ปล่อยว่าง */
export function toLabelDraft(
  tenant: LabelSource & { kind: string },
): LabelDraft {
  const field = (key: LabelKey) => {
    const defaults = kindDefaults(tenant.kind)[key]
    const saved = tenant.labels?.[key]
    const own = (lang: 'th' | 'en') =>
      saved?.[lang] && saved[lang] !== defaults[lang] ? saved[lang] : ''
    return { th: own('th'), en: own('en') }
  }
  return { tenant: field('tenant'), department: field('department') }
}

/**
 * `PUT` แทนที่ทั้งชุด และ `GET` เติมค่าเริ่มต้นมาให้ — ส่งเฉพาะ key ที่ต่างจาก
 * ค่าเริ่มต้น ไม่งั้นค่าเริ่มต้นถูกบันทึกถาวรและไม่เปลี่ยนตาม kind อีก
 */
export function toLabelsPayload(kind: string, draft: LabelDraft): Labels {
  const payload: Labels = {}
  for (const key of ['tenant', 'department'] as const) {
    const defaults = kindDefaults(kind)[key]
    const th = draft[key].th.trim() || defaults.th
    const en = draft[key].en.trim() || defaults.en
    if (th !== defaults.th || en !== defaults.en) payload[key] = { th, en }
  }
  return payload
}

/** ได้ทั้ง `{}` = reset เป็นค่าเริ่มต้นทั้งหมด */
export async function updateTenantLabels(
  id: string,
  labels: Labels,
): Promise<Tenant> {
  const { data } = await authApiClient.put(
    `/tenant/${encodeURIComponent(id)}/labels`,
    { labels },
  )
  return TenantSchema.parse(data)
}

/** แทนที่ทั้งชุด — SUPER, SERVICE เท่านั้น ผู้ใช้เห็นผลเมื่อ refresh token ครั้งถัดไป */
export async function updateTenantProducts(
  id: string,
  products: ProductId[],
): Promise<Tenant> {
  const { data } = await authApiClient.put(
    `/tenant/${encodeURIComponent(id)}/products`,
    { products },
  )
  return TenantSchema.parse(data)
}
