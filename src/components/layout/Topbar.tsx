'use client'

import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'

import { NotificationBell } from '@/components/features/smtrack/notifications/NotificationBell'
import { useHydrated } from '@/hooks/useHydrated'
import { useProducts } from '@/hooks/useProducts'
import { useTenantWords } from '@/hooks/useTenants'
import { useAuthStore } from '@/store/useAuthStore'

import { getNavItem } from './navItems'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'

export function Topbar() {
  const pathname = usePathname()
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)
  const hasSmtrack = useProducts().includes('smtrack')
  const { tenantWord } = useTenantWords(undefined, hydrated && !!user)
  const item = getNavItem(pathname)
  const title = item?.word && hydrated ? tenantWord : (item?.label ?? 'SMtrack')

  return (
    <header className="topbar-surface sticky top-0 z-40 border-b border-base-300 shadow-sm backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-3 md:px-6">
        <label
          htmlFor="main-drawer"
          role="button"
          className="btn btn-square btn-ghost btn-sm lg:hidden"
          aria-label="เปิดเมนู"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </label>

        {/* ชื่อหน้าเป็น span ไม่ใช่ heading เพื่อไม่ให้ชนกับ <h1> ของแต่ละหน้า */}
        <nav aria-label="breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-2 text-sm">
            <li className="hidden text-base-content/50 sm:block">SMtrack</li>
            <li className="hidden text-base-content/30 sm:block">/</li>
            <li className="min-w-0">
              <span className="block truncate font-semibold">{title}</span>
            </li>
          </ol>
        </nav>

        {hasSmtrack && <NotificationBell />}
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  )
}
