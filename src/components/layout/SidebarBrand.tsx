'use client'

import Link from 'next/link'

import { AppLogo } from '@/components/ui/AppLogo'
import { useCurrentUser } from '@/hooks/useCurrentUser'

export function SidebarBrand() {
  const { data: user, hydrated } = useCurrentUser()

  const tenant = hydrated ? user?.tenant : undefined

  return (
    <div className="flex items-center gap-3 border-b border-base-300 bg-linear-to-b from-primary/5 to-transparent px-5 py-4">
      <AppLogo />

      <div className="min-w-0">
        <Link href="/" className="block truncate font-semibold text-[1.21rem]">
          SMtrack Dashboard
        </Link>
        <span className="block truncate text-[0.73rem] text-base-content/50">
          {tenant?.name ?? 'IoT telemetry monitoring'}
        </span>
      </div>
    </div>
  )
}
