import type { Tier, UserJwtPayload } from '@/types/auth'

export type PermissionSubject =
  Pick<UserJwtPayload, 'role' | 'tier'> | null | undefined

// สอง service ตัดสินสิทธิ์ไม่เหมือนกัน (wiki `auth.md`):
// - log service (`/log`) ดูที่ **ชื่อ role** — role ที่กำหนดเองถือเป็นผู้ใช้ทั่วไป
// - auth service (`/auth`) ดูที่ **tier**
// ถ้า guard ฝั่ง service เปลี่ยน ต้องแก้ที่นี่ด้วย ไม่งั้นผู้ใช้จะเห็นปุ่มที่กดแล้วได้ 403
const LOG_MANAGE_ROLES = ['SUPER', 'SERVICE', 'ADMIN']
const LOG_SERVICE_ROLES = ['SUPER', 'SERVICE']
/** role ที่ log service ให้เห็นเกินกว่า department ของตัวเอง */
const LOG_WIDE_SCOPE_ROLES = ['SUPER', 'SERVICE', 'ADMIN', 'LEGACY_ADMIN']

function hasRole(user: PermissionSubject, allowed: string[]): boolean {
  return !!user && allowed.includes(user.role)
}

function hasTier(user: PermissionSubject, allowed: string[]): boolean {
  return !!user && allowed.includes(user.tier)
}

/** `/log`: swap, audit, config, probe, firmware และฟอร์มจัดการอุปกรณ์ */
export function canManageDevices(user: PermissionSubject): boolean {
  return hasRole(user, LOG_MANAGE_ROLES)
}

/** `/log`: แจ้งซ่อม, ประกัน, backup/archive */
export function canManageService(user: PermissionSubject): boolean {
  return hasRole(user, LOG_SERVICE_ROLES)
}

/** หน้า backup และคลังเฟิร์มแวร์ของทุกระบบ (`/settings/{backup,firmware}`) */
export function canManageSystemFiles(user: PermissionSubject): boolean {
  return hasRole(user, ['SUPER'])
}

/**
 * foam ให้เขียนได้เฉพาะ role ใน `JWT_ADMIN_ROLES` (ค่าเริ่มต้น SUPER, ADMIN) —
 * ไม่เหมือน `/log` ตรงที่ SERVICE เป็นอ่านอย่างเดียว
 */
export function canManageTlog(user: PermissionSubject): boolean {
  return hasRole(user, ['SUPER', 'ADMIN'])
}

/** เฟิร์มแวร์ tlog ใช้ร่วมกันทุกองค์กร อัปโหลด/ลบได้เฉพาะ SUPER */
export function canPublishTlogFirmware(user: PermissionSubject): boolean {
  return hasRole(user, ['SUPER'])
}

export function canManageUsers(user: PermissionSubject): boolean {
  return hasTier(user, ['SUPER', 'SERVICE', 'ADMIN'])
}

/** วอร์ด/department */
export function canManageDepartments(user: PermissionSubject): boolean {
  return hasTier(user, ['SUPER', 'SERVICE'])
}

/** โรงพยาบาล/tenant */
export function canManageTenants(user: PermissionSubject): boolean {
  return hasTier(user, ['SUPER', 'SERVICE'])
}

/** ลบ tenant เป็นสิทธิ์ของ SUPER เท่านั้น (แคบกว่าการแก้ไข) */
export function canDeleteTenant(user: PermissionSubject): boolean {
  return hasTier(user, ['SUPER'])
}

/**
 * ผู้ใช้ที่เข้าระบบได้แต่ยังไม่เห็นข้อมูลอะไรเลย (สมัครเองเป็น GUEST หรือยังไม่ถูก
 * กำหนด department) — ต่างจากหน้าว่างเพราะไม่มีอุปกรณ์ จึงต้องบอกให้รู้
 */
export function isPendingApproval(
  user: Pick<UserJwtPayload, 'role' | 'tier' | 'departmentIds'>,
): boolean {
  if (user.tier === 'GUEST') return true
  return (
    !LOG_WIDE_SCOPE_ROLES.includes(user.role) && !user.departmentIds?.length
  )
}

// role ceiling ของ auth service (wiki `auth.md`) — ใช้กับการให้ role และการแก้/ลบ
// ผู้ใช้ที่ถือ role นั้นอยู่
const ASSIGNABLE_TIERS: Record<Tier, Tier[]> = {
  SUPER: ['SUPER', 'SERVICE', 'ADMIN', 'MEMBER', 'GUEST'],
  SERVICE: ['SERVICE', 'ADMIN', 'MEMBER', 'GUEST'],
  ADMIN: ['MEMBER', 'GUEST'],
  MEMBER: [],
  GUEST: [],
}
const PLATFORM_ROLES = ['SUPER', 'SERVICE', 'GUEST'] as const

type RoleTier = { name: string; tier: Tier }

/** role ที่ไม่อยู่ใน catalogue ถือเป็น ADMIN เหมือนที่ server ทำ */
export function roleTier(role: string, catalogue: RoleTier[]): Tier {
  const platform = PLATFORM_ROLES.find((name) => name === role)
  return platform ?? catalogue.find((d) => d.name === role)?.tier ?? 'ADMIN'
}

export function canAssignTier(user: PermissionSubject, target: Tier): boolean {
  return !!user && ASSIGNABLE_TIERS[user.tier].includes(target)
}

/** ชื่อ role ที่ผู้ใช้คนนี้กำหนดให้คนอื่นได้ใน tenant ที่ใช้ catalogue นี้ */
export function assignableRoles(
  user: PermissionSubject,
  catalogue: RoleTier[],
): string[] {
  const names = new Set([...catalogue.map((d) => d.name), ...PLATFORM_ROLES])
  return [...names].filter((name) =>
    canAssignTier(user, roleTier(name, catalogue)),
  )
}
