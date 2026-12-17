'use client'

import { NotificationCategoryStatsRow } from '@/components/features/smtrack/devices/NotificationCategoryStatsRow'
import { Card } from '@/components/ui/Card'
import { useOverviewDevices } from '@/hooks/useOverviewDevices'
import { useProducts } from '@/hooks/useProducts'

import { OverviewDeviceTable } from './OverviewDeviceTable'
import { ProductSummaryCard } from './ProductSummaryCard'

export function MultiProductOverview() {
  const hasSmtrack = useProducts().includes('smtrack')
  const sources = useOverviewDevices()

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-3">
        {sources.map((source) => (
          <ProductSummaryCard key={source.product} data={source} />
        ))}
      </div>
      {hasSmtrack && <NotificationCategoryStatsRow />}
      <Card title="อุปกรณ์ทุกระบบ" description="รายการที่ผิดปกติขึ้นก่อน">
        <OverviewDeviceTable sources={sources} />
      </Card>
    </div>
  )
}
