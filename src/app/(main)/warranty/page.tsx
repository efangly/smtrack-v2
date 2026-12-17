import { Suspense } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'
import { WarrantyList } from '@/components/features/smtrack/warranty/WarrantyList'

export default function WarrantyPage() {
  return (
    <ProductGuard product="smtrack">
      <div className="flex flex-col gap-6">
        <SettingsGuard permission="warranty">
          <Suspense
            fallback={<span className="loading loading-spinner loading-md" />}
          >
            <WarrantyList />
          </Suspense>
        </SettingsGuard>
      </div>
    </ProductGuard>
  )
}
