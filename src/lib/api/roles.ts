import { z } from 'zod'

import { authApiClient } from '@/lib/apiClient'

// SUPER, SERVICE, GUEST เป็น platform role จึงไม่อยู่ใน catalogue
export const RoleDefinitionSchema = z.object({
  name: z.string(),
  tier: z.enum(['SUPER', 'SERVICE', 'ADMIN', 'MEMBER', 'GUEST']),
})
export type RoleDefinition = z.infer<typeof RoleDefinitionSchema>

export async function getRoles(kind: string): Promise<RoleDefinition[]> {
  const { data } = await authApiClient.get('/role', { params: { kind } })
  return z.array(RoleDefinitionSchema).parse(data)
}
