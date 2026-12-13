import type { Metadata } from 'next'
import { Suspense } from 'react'

import { LegacyDeviceList } from '@/components/features/legacy/LegacyDeviceList'
import { Card } from '@/components/ui/Card'

export const metadata: Metadata = { title: 'อุปกรณ์รุ่นเดิม | SMtrack' }

export default function LegacyDevicesPage() {
  return (
    <Card title="รายการอุปกรณ์รุ่นเดิม">
      <Suspense
        fallback={<span className="loading loading-spinner loading-md" />}
      >
        <LegacyDeviceList />
      </Suspense>
    </Card>
  )
}
