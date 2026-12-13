import { authApiClient } from '@/lib/apiClient'
import { DepartmentSchema, type Department } from '@/lib/api/tenants'

// อ่าน department ได้จาก `GET /auth/tenant` อยู่แล้ว (`useTenants`) ที่นี่มีเฉพาะการเขียน
export async function createDepartment(dto: {
  tenantId: string
  name: string
}): Promise<Department> {
  const { data } = await authApiClient.post('/department', dto)
  return DepartmentSchema.parse(data)
}

/** ย้าย department ข้าม tenant ไม่ได้ */
export async function updateDepartment(
  id: string,
  dto: { name: string },
): Promise<Department> {
  const { data } = await authApiClient.put(
    `/department/${encodeURIComponent(id)}`,
    dto,
  )
  return DepartmentSchema.parse(data)
}

export async function deleteDepartment(id: string): Promise<void> {
  await authApiClient.delete(`/department/${encodeURIComponent(id)}`)
}
