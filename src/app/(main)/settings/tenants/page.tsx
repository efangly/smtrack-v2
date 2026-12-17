import type { Metadata } from 'next'
import { Suspense } from 'react'

import { TenantList } from '@/components/features/settings/TenantList'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'

export const metadata: Metadata = { title: 'องค์กร | SMtrack' }

export default function SettingsTenantsPage() {
  return (
    <SettingsGuard permission="tenants">
      <Suspense
        fallback={<span className="loading loading-spinner loading-md" />}
      >
        <TenantList />
      </Suspense>
    </SettingsGuard>
  )
}
