import type { Metadata } from 'next'

import { TlogDeviceList } from '@/components/features/tlog/TlogDeviceList'
import { Card } from '@/components/ui/Card'

export const metadata: Metadata = { title: 'อุปกรณ์ tlog | SMtrack' }

export default function TlogDevicesPage() {
  return (
    <Card title="รายการอุปกรณ์ tlog">
      <TlogDeviceList />
    </Card>
  )
}
