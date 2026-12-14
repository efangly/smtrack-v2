import { Card } from '@/components/ui/Card'
import { MultiProductOverview } from '@/components/features/overview/MultiProductOverview'
import { DeviceList } from '@/components/features/smtrack/devices/DeviceList'
import { NotificationCategoryStatsRow } from '@/components/features/smtrack/devices/NotificationCategoryStatsRow'
import { ENABLED_PRODUCTS } from '@/lib/products'

export default function DashboardOverviewPage() {
  // เปิดระบบเดียว (SMtrack) ใช้หน้าเดิม
  if (ENABLED_PRODUCTS.some((product) => product !== 'smtrack')) {
    return <MultiProductOverview />
  }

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
