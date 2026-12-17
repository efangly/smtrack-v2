import { Suspense } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'
import { RepairAggregateList } from '@/components/features/smtrack/repairs/RepairAggregateList'

export default function RepairsPage() {
  return (
    <ProductGuard product="smtrack">
      <div className="flex flex-col gap-6">
        <SettingsGuard permission="repairs">
          <Suspense
            fallback={<span className="loading loading-spinner loading-md" />}
          >
            <RepairAggregateList />
          </Suspense>
        </SettingsGuard>
      </div>
    </ProductGuard>
  )
}
