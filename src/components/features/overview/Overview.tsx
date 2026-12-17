'use client'

import { PackageX } from 'lucide-react'

import { DeviceList } from '@/components/features/smtrack/devices/DeviceList'
import { NotificationCategoryStatsRow } from '@/components/features/smtrack/devices/NotificationCategoryStatsRow'
import { Card } from '@/components/ui/Card'
import { useHydrated } from '@/hooks/useHydrated'
import { useProducts } from '@/hooks/useProducts'

import { MultiProductOverview } from './MultiProductOverview'

/** เลือกหน้าแรกตามระบบที่ผู้ใช้เข้าได้ */
export function Overview() {
  const hydrated = useHydrated()
  const products = useProducts()

  if (!hydrated) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 p-12 text-center">
        <PackageX
          className="h-10 w-10 text-base-content/40"
          aria-hidden="true"
        />
        <h2 className="text-xl font-semibold">องค์กรยังไม่ได้เปิดใช้ระบบใด</h2>
        <p className="max-w-md text-sm text-base-content/60">
          กรุณาติดต่อผู้ให้บริการเพื่อเปิดใช้งาน
          แล้วออกจากระบบและเข้าสู่ระบบใหม่
        </p>
      </div>
    )
  }

  if (products.some((product) => product !== 'smtrack')) {
    return <MultiProductOverview />
  }

  // มีแค่ SMtrack
  return (
    <div className="flex flex-col gap-6">
      <NotificationCategoryStatsRow />

      <Card
        title="อุปกรณ์ทั้งหมด"
        description="ค้นหาและกรองตามสถานะการเชื่อมต่อ"
      >
        <DeviceList />
      </Card>
    </div>
  )
}
