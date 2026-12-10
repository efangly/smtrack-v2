'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Hourglass } from 'lucide-react'

import { useHydrated } from '@/hooks/useHydrated'
import { isPendingApproval } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

// หน้าที่ยังใช้ได้ระหว่างรออนุมัติ
const ALLOWED_PATHS = ['/settings/account', '/settings/notifications']

export function PendingApprovalGate({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)

  if (
    !hydrated ||
    !user ||
    !isPendingApproval(user) ||
    ALLOWED_PATHS.includes(pathname)
  ) {
    return <>{children}</>
  }

  return (
    <div className="flex flex-col items-center gap-3 p-12 text-center">
      <Hourglass className="h-10 w-10 text-base-content/40" aria-hidden="true" />
      <h2 className="text-xl font-semibold">รอการอนุมัติ</h2>
      <p className="max-w-md text-sm text-base-content/60">
        บัญชีของคุณยังไม่ได้รับสิทธิ์เข้าถึงข้อมูล
        กรุณาติดต่อผู้ดูแลระบบขององค์กร แล้วออกจากระบบและเข้าสู่ระบบใหม่
      </p>
    </div>
  )
}
