import { Suspense } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { DeviceNotificationsPanel } from '@/components/features/smtrack/notifications/DeviceNotificationsPanel'

export default function NotificationsPage() {
  return (
    <ProductGuard product="smtrack">
      <div className="flex flex-col gap-6">
        <Suspense
          fallback={<span className="loading loading-spinner loading-md" />}
        >
          <DeviceNotificationsPanel />
        </Suspense>
      </div>
    </ProductGuard>
  )
}
