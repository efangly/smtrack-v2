import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { DeviceSettingsList } from '@/components/features/smtrack/settings/DeviceSettingsList'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'

export const metadata: Metadata = { title: 'จัดการอุปกรณ์ | SMtrack' }

export default function SettingsDevicesPage() {
  return (
    <ProductGuard product="smtrack">
      <SettingsGuard permission="devices">
        <Suspense fallback={<span className="loading loading-spinner loading-md" />}>
          <DeviceSettingsList />
        </Suspense>
      </SettingsGuard>
    </ProductGuard>
  )
}
