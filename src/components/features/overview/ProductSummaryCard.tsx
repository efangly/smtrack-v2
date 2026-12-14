'use client'

import Link from 'next/link'

import { Card } from '@/components/ui/Card'
import type { ProductDevices } from '@/hooks/useOverviewDevices'
import { PRODUCT_LABELS, type ProductId } from '@/lib/products'

export const PRODUCT_LIST_PATHS: Record<ProductId, string> = {
  smtrack: '/smtrack/devices',
  legacy: '/legacy/devices',
  mcold: '/mcold/devices',
}

export function ProductSummaryCard({ data }: { data: ProductDevices }) {
  const { product, devices, isLoading, isError, truncated } = data
  const lost = devices.filter((d) => d.connectivity === 'lost').length
  const alarming = devices.filter((d) => d.alarm === 'active').length
  const stats = [
    {
      label: 'อุปกรณ์',
      value: truncated ? `${devices.length}+` : devices.length,
    },
    { label: 'ติดต่อไม่ได้', value: lost, bad: lost > 0 },
    // `/log` ไม่มีสถานะเกินเกณฑ์ต่อเครื่อง ดูจำนวนแจ้งเตือนแยกประเภทด้านล่างแทน
    ...(product === 'smtrack'
      ? []
      : [{ label: 'มีสัญญาณเตือน', value: alarming, bad: alarming > 0 }]),
  ]

  return (
    <section aria-label={PRODUCT_LABELS[product]}>
      <Card
        title={PRODUCT_LABELS[product]}
        className="h-full"
        action={
          <Link href={PRODUCT_LIST_PATHS[product]} className="link text-xs">
            ดูทั้งหมด
          </Link>
        }
      >
        {isLoading ? (
          <span className="skeleton h-10 w-full" />
        ) : isError && devices.length === 0 ? (
          <p role="alert" className="text-sm text-error">
            โหลดข้อมูลระบบนี้ไม่สำเร็จ
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-2">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-xs text-base-content/60">{stat.label}</dt>
                  <dd
                    className={`text-2xl font-semibold tabular-nums ${stat.bad ? 'text-error' : ''}`}
                  >
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
            {isError && (
              <p role="alert" className="text-xs text-warning">
                อัปเดตล่าสุดไม่สำเร็จ ตัวเลขอาจเก่า
              </p>
            )}
          </>
        )}
      </Card>
    </section>
  )
}
