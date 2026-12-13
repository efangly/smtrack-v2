import { z } from 'zod'

import { authApiClient } from '@/lib/apiClient'
import { hasFile, toFormData } from '@/lib/api/formData'

/** คำเรียก tenant/department ของแต่ละ kind เช่น `labels.department.th` = "วอร์ด" */
export const LabelsSchema = z.record(z.string(), z.record(z.string(), z.string()))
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

const DEFAULT_LABELS = { tenant: 'โรงพยาบาล', department: 'วอร์ด' }

export function tenantLabel(
  tenant: { labels?: Labels | null } | null | undefined,
  key: keyof typeof DEFAULT_LABELS,
): string {
  const label = tenant?.labels?.[key]
  return label?.th ?? label?.en ?? DEFAULT_LABELS[key]
}
