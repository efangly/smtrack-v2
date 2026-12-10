'use client'

import { useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { LogOut, User } from 'lucide-react'

import { Dropdown } from '@/components/ui/Dropdown'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { useHydrated } from '@/hooks/useHydrated'
import { revokeSession } from '@/lib/api/auth'
import { useAuthStore } from '@/store/useAuthStore'
import { roleLabel } from '@/types/auth'

export function UserMenu() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  const logout = useAuthStore((state) => state.logout)
  const logoutDialogRef = useRef<ConfirmDialogHandle>(null)

  const onLogout = async () => {
    // ออกจากระบบฝั่ง client ต้องสำเร็จเสมอ ถึง server จะตอบไม่ได้
    await revokeSession().catch(() => {})
    logout()
    // กันบัญชีถัดไปในแท็บเดียวกันเห็นข้อมูลที่ cache ไว้
    queryClient.clear()
    router.push('/login')
  }

  if (!hydrated || !payload) return null

  return (
    <>
      <Dropdown
        ariaLabel="เมนูผู้ใช้"
        trigger={<User className="h-4 w-4" aria-hidden="true" />}
        panelClassName="w-56 p-2"
      >
        {(close) => (
          <div className="flex flex-col gap-2">
            <div className="px-2 py-1 text-sm">
              <p className="truncate font-semibold">{payload.name}</p>
              <p className="text-base-content/60">{roleLabel(payload.role)}</p>
            </div>
            <div className="divider my-0" />
            <button
              type="button"
              className="btn btn-ghost btn-sm justify-start gap-2"
              onClick={() => {
                close()
                logoutDialogRef.current?.showModal()
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              ออกจากระบบ
            </button>
          </div>
        )}
      </Dropdown>

      <ConfirmDialog
        ref={logoutDialogRef}
        title="ยืนยันออกจากระบบ"
        description="คุณต้องการออกจากระบบใช่หรือไม่?"
        confirmLabel="ออกจากระบบ"
        onConfirm={onLogout}
      />
    </>
  )
}
