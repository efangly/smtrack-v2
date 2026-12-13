import { z } from 'zod'

import { authApiClient } from '@/lib/apiClient'
import { toFormData } from '@/lib/api/formData'
import { LabelsSchema } from '@/lib/api/tenants'

// เฉพาะ field ของ `User` (auth v2) ที่หน้าจัดการผู้ใช้ใช้
export const UserSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  departmentIds: z.array(z.string()),
  username: z.string(),
  status: z.boolean(),
  role: z.string(),
  display: z.string().nullable(),
  pic: z.string().nullable(),
  comment: z.string().nullable(),
  // PUT/POST อาจตอบกลับมาโดยไม่ preload tenant จึงเป็น optional
  tenant: z
    .object({
      name: z.string(),
      kind: z.string(),
      labels: LabelsSchema.nullish(),
    })
    .nullish(),
  departments: z.array(z.object({ id: z.string(), name: z.string() })).nullish(),
})
export type User = z.infer<typeof UserSchema>

export type CreateUserInput = {
  tenantId: string
  departmentIds?: string[]
  username: string
  password: string
  role?: string
  status?: boolean
  display?: string
  comment?: string
}

/** ไม่มี password — เปลี่ยนรหัสได้ทาง `resetPassword` เท่านั้น */
export type UpdateUserInput = Partial<Omit<CreateUserInput, 'password'>>

export type ResetPasswordInput = {
  password: string
  /** รหัสเดิมของ **บัญชีเป้าหมาย** — ทุกคนยกเว้น SUPER ต้องส่ง */
  oldPassword?: string
}

export async function getUsers(): Promise<User[]> {
  const { data } = await authApiClient.get('/user')
  return z.array(UserSchema).parse(data)
}

export async function createUser(dto: CreateUserInput): Promise<User> {
  const { data } = await authApiClient.post('/user', dto)
  return UserSchema.parse(data)
}

export async function updateUser(
  id: string,
  dto: UpdateUserInput,
): Promise<User> {
  const { data } = await authApiClient.put(
    `/user/${encodeURIComponent(id)}`,
    dto,
  )
  return UserSchema.parse(data)
}

// รูปส่งแยกเป็น multipart ต่างหาก: POST /user ไม่อ่านไฟล์ และการส่ง departmentIds
// (array) ผ่าน multipart ยังไม่เคยยืนยันว่า server อ่านได้
export async function updateUserPicture(id: string, image: File): Promise<User> {
  const { data } = await authApiClient.put(
    `/user/${encodeURIComponent(id)}`,
    toFormData({ image }),
  )
  return UserSchema.parse(data)
}

export async function deleteUser(id: string): Promise<User> {
  const { data } = await authApiClient.delete(`/user/${encodeURIComponent(id)}`)
  return UserSchema.parse(data)
}

/** path ใช้ **username** ไม่ใช่ id และผลลัพธ์เป็นข้อความ ไม่ใช่ entity */
export async function resetPassword(
  username: string,
  dto: ResetPasswordInput,
): Promise<string> {
  const { data } = await authApiClient.patch(
    `/reset/${encodeURIComponent(username)}`,
    dto,
  )
  return z.string().parse(data)
}
