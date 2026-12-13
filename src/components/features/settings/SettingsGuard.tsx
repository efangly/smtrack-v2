'use client'

import type { ReactNode } from 'react'

import { useHydrated } from '@/hooks/useHydrated'
import {
  canManageDevices,
  canManageMcold,
  canManageTenants,
  canManageService,
  canManageUsers,
  canManageDepartments,
  type PermissionSubject,
} from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

// รับเป็น key แทน predicate เพราะหน้าที่เรียกใช้เป็น Server Component
// ซึ่งส่ง function ข้ามไปยัง Client Component ไม่ได้
const CHECKS: Record<string, (user: PermissionSubject) => boolean> = {
  users: canManageUsers,
  departments: canManageDepartments,
  tenants: canManageTenants,
  devices: canManageDevices,
  repairs: canManageService,
  warranty: canManageService,
  backup: canManageService,
  firmware: canManageDevices,
  mcold: canManageMcold,
}

export type SettingsPermission = keyof typeof CHECKS

/**
 * กันหน้าตามสิทธิ์ ฝั่ง client — `src/proxy.ts` เช็คแค่ว่ามี token cookie
 * ไม่ได้เช็ค role จึงต้องกันอีกชั้นที่นี่ (backend มี RolesGuard เป็นด่านจริงอยู่แล้ว)
 */
export function SettingsGuard({
  permission,
  children,
}: {
  permission: SettingsPermission
  children: ReactNode
}) {
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)

  if (!hydrated) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    )
  }

  if (!CHECKS[permission](user)) {
    return (
      <div className="alert alert-warning">
        <span>คุณไม่มีสิทธิ์เข้าถึงหน้านี้</span>
      </div>
    )
  }

  return <>{children}</>
}
