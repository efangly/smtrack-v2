import {
  canDeleteTenant,
  canManageDevices,
  canManageTenants,
  canManageService,
  canManageTlog,
  canPublishTlogFirmware,
  canManageSystemFiles,
  canManageUsers,
  canManageDepartments,
  isPendingApproval,
  type PermissionSubject,
  assignableRoles,
  roleTier,
} from './permissions'
import type { Tier } from '@/types/auth'

type Subject = NonNullable<PermissionSubject>

// role ตัวอย่างคู่กับ tier ของมัน — LAB_MANAGER คือ role ที่กำหนดเอง
const SUBJECTS: Record<string, Subject> = {
  SUPER: { role: 'SUPER', tier: 'SUPER' },
  SERVICE: { role: 'SERVICE', tier: 'SERVICE' },
  ADMIN: { role: 'ADMIN', tier: 'ADMIN' },
  LAB_MANAGER: { role: 'LAB_MANAGER', tier: 'ADMIN' },
  USER: { role: 'USER', tier: 'MEMBER' },
  GUEST: { role: 'GUEST', tier: 'GUEST' },
}

// ตารางนี้ต้องตรงกับ guard ของ log service (ชื่อ role) และ auth service (tier)
// ถือเป็นสัญญาระหว่าง repo — ดู wiki `auth.md`
const EXPECTED: [string, (user: PermissionSubject) => boolean, string[]][] = [
  ['canManageDevices', canManageDevices, ['SUPER', 'SERVICE', 'ADMIN']],
  ['canManageService', canManageService, ['SUPER', 'SERVICE']],
  // foam: `JWT_ADMIN_ROLES` ค่าเริ่มต้น
  ['canManageTlog', canManageTlog, ['SUPER', 'ADMIN']],
  ['canPublishTlogFirmware', canPublishTlogFirmware, ['SUPER']],
  ['canManageSystemFiles', canManageSystemFiles, ['SUPER']],
  [
    'canManageUsers',
    canManageUsers,
    ['SUPER', 'SERVICE', 'ADMIN', 'LAB_MANAGER'],
  ],
  ['canManageDepartments', canManageDepartments, ['SUPER', 'SERVICE']],
  ['canManageTenants', canManageTenants, ['SUPER', 'SERVICE']],
  ['canDeleteTenant', canDeleteTenant, ['SUPER']],
]

describe('permissions', () => {
  it.each(EXPECTED)('%s allows exactly the expected roles', (_n, fn, ok) => {
    for (const [name, subject] of Object.entries(SUBJECTS)) {
      expect([name, fn(subject)]).toEqual([name, ok.includes(name)])
    }
  })

  it.each(EXPECTED)('%s denies a missing user', (_n, fn) => {
    expect(fn(undefined)).toBe(false)
    expect(fn(null)).toBe(false)
  })
})

describe('isPendingApproval', () => {
  const check = (role: string, tier: Tier, departmentIds: string[]) =>
    isPendingApproval({ role, tier, departmentIds })

  it('holds back guests and members without a department', () => {
    expect(check('GUEST', 'GUEST', ['d1'])).toBe(true)
    expect(check('USER', 'MEMBER', [])).toBe(true)
    // log service มอง role ที่กำหนดเองเป็นผู้ใช้ทั่วไป ถึง tier จะเป็น ADMIN
    expect(check('LAB_MANAGER', 'ADMIN', [])).toBe(true)
  })

  it('lets tenant-wide roles and members with a department through', () => {
    expect(check('ADMIN', 'ADMIN', [])).toBe(false)
    expect(check('SUPER', 'SUPER', [])).toBe(false)
    expect(check('USER', 'MEMBER', ['d1'])).toBe(false)
  })
})

describe('role ceiling', () => {
  const catalogue = [
    { name: 'ADMIN', tier: 'ADMIN' as const },
    { name: 'USER', tier: 'MEMBER' as const },
    { name: 'LAB_HEAD', tier: 'ADMIN' as const },
  ]
  const as = (tier: 'SUPER' | 'SERVICE' | 'ADMIN' | 'MEMBER') => ({
    role: tier,
    tier,
  })

  it('treats a role missing from the catalogue as ADMIN', () => {
    expect(roleTier('GONE', catalogue)).toBe('ADMIN')
    expect(roleTier('SERVICE', catalogue)).toBe('SERVICE')
  })

  it('limits which roles each tier may assign', () => {
    expect(assignableRoles(as('SUPER'), catalogue)).toContain('SUPER')
    expect(assignableRoles(as('SERVICE'), catalogue)).not.toContain('SUPER')
    expect(assignableRoles(as('ADMIN'), catalogue)).toEqual(['USER', 'GUEST'])
    expect(assignableRoles(as('MEMBER'), catalogue)).toEqual([])
  })
})
