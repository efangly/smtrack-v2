import { z } from 'zod'

import { authApiClient } from '@/lib/apiClient'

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
  departments: z.array(DepartmentSchema).nullish(),
})
export type Tenant = z.infer<typeof TenantSchema>

export async function getTenants(): Promise<Tenant[]> {
  const { data } = await authApiClient.get('/tenant')
  return z.array(TenantSchema).parse(data)
}

const DEFAULT_LABELS = { tenant: 'โรงพยาบาล', department: 'วอร์ด' }

export function tenantLabel(
  tenant: { labels?: Labels | null } | null | undefined,
  key: keyof typeof DEFAULT_LABELS,
): string {
  const label = tenant?.labels?.[key]
  return label?.th ?? label?.en ?? DEFAULT_LABELS[key]
}
