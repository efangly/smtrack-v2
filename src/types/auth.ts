import { z } from 'zod'

export const ROLE_LABELS = {
  SUPER: 'ผู้ดูแลระบบสูงสุด',
  SERVICE: 'ฝ่ายบริการ',
  ADMIN: 'ผู้ดูแลองค์กร',
  USER: 'ผู้ใช้งาน',
  LEGACY_ADMIN: 'ผู้ดูแล (ระบบเดิม)',
  LEGACY_USER: 'ผู้ใช้งาน (ระบบเดิม)',
  GUEST: 'ผู้เยี่ยมชม',
} as const
export type Role = keyof typeof ROLE_LABELS

/** auth v2 มี role ที่กำหนดเองได้ จึงเป็น string ใดก็ได้ ไม่จำกัดแค่ `Role` */
export function roleLabel(role: string): string {
  return (ROLE_LABELS as Record<string, string>)[role] ?? role
}

/** ระดับอำนาจของ role — auth service ตัดสินสิทธิ์ด้วยค่านี้ ไม่ใช่ชื่อ role */
export type Tier = 'SUPER' | 'SERVICE' | 'ADMIN' | 'MEMBER' | 'GUEST'

export type TenantKind =
  'HOSPITAL' | 'LAB' | 'FACTORY' | 'CLINIC' | 'PHARMACY' | 'OTHER'

/** claim ของ access token จาก auth v2 — ใช้เพื่อแสดง/ซ่อน UI เท่านั้น */
export interface UserJwtPayload {
  id: string
  name: string
  role: string
  tier: Tier
  tenantId: string
  tenantKind: TenantKind | ''
  departmentIds: string[]
  permissions: string[]
  /** product ที่เปิดใช้ได้ — ไม่มีเมื่อ auth service ยังไม่ได้ deploy รุ่นที่ออก claim นี้ */
  products?: string[]
  exp?: number
}

export const LoginRequestSchema = z.object({
  username: z
    .string()
    .min(1, 'กรุณากรอกชื่อผู้ใช้')
    .max(50, 'ชื่อผู้ใช้ยาวไม่เกิน 50 ตัวอักษร'),
  password: z
    .string()
    .min(4, 'รหัสผ่านอย่างน้อย 4 ตัวอักษร')
    .max(20, 'รหัสผ่านยาวไม่เกิน 20 ตัวอักษร'),
})
export type LoginRequest = z.infer<typeof LoginRequestSchema>

export interface LoginResult {
  token: string
  refreshToken: string
  id: string
  name: string | null
  tenantId: string
  departmentIds: string[]
  role: string
  tier: Tier
  tenantKind: TenantKind | ''
  permissions: string[]
  products?: string[]
  pic: string | null
}

export interface RefreshResult {
  token: string
  refreshToken: string
}
