import { z } from 'zod'

import { authApiClient } from '@/lib/apiClient'
import { toFormData } from '@/lib/api/formData'
import { LabelsSchema } from '@/lib/api/tenants'

// เฉพาะ field ของ `GET /auth/user/:id` (auth v2) ที่หน้าบัญชีและ sidebar ใช้
export const MeSchema = z.object({
  id: z.string(),
  username: z.string(),
  display: z.string().nullable(),
  pic: z.string().nullable(),
  tenant: z
    .object({
      name: z.string(),
      pic: z.string().nullish(),
      labels: LabelsSchema.nullish(),
    })
    .nullish(),
  departments: z.array(z.object({ id: z.string(), name: z.string() })).nullish(),
})
export type Me = z.infer<typeof MeSchema>

export async function getMe(id: string): Promise<Me> {
  const { data } = await authApiClient.get(`/user/${encodeURIComponent(id)}`)
  return MeSchema.parse(data)
}

export async function updateMyPicture(id: string, image: File): Promise<Me> {
  const { data } = await authApiClient.put(
    `/user/${encodeURIComponent(id)}`,
    toFormData({ image }),
  )
  return MeSchema.parse(data)
}
