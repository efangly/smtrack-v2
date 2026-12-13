import type { Metadata } from 'next'

import { McoldDeviceList } from '@/components/features/mcold/McoldDeviceList'
import { Card } from '@/components/ui/Card'

export const metadata: Metadata = { title: 'อุปกรณ์ mCOLD | SMtrack' }

export default function McoldDevicesPage() {
  return (
    <Card title="รายการอุปกรณ์ mCOLD">
      <McoldDeviceList />
    </Card>
  )
}
