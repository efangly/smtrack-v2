'use client'

import Link from 'next/link'
import { useState } from 'react'

import { Pagination } from '@/components/ui/Pagination'
import type { LegacyAlert } from '@/lib/api/legacy/notifications'
import { formatLegacyDateTime } from '@/lib/api/legacy/time'
import { legacyDevicePath } from '@/lib/products'

/** server ส่งรายการแจ้งเตือนมาทั้งชุด จึงแบ่งหน้าฝั่ง client */
export function LegacyAlertTable({
  alerts,
  showDevice = false,
}: {
  alerts: LegacyAlert[]
  showDevice?: boolean
}) {
  const [requested, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  // รายการสั้นลงได้เมื่อค้นหาหรือ refetch
  const page = Math.min(
    requested,
    Math.max(1, Math.ceil(alerts.length / limit)),
  )

  if (alerts.length === 0) {
    return <p className="text-base-content/60">ไม่มีการแจ้งเตือน</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="scrollbar-slim overflow-x-auto">
        <table className="table table-zebra table-sm">
          <thead>
            <tr>
              <th>เวลา</th>
              {showDevice && <th>อุปกรณ์</th>}
              <th>โพรบ</th>
              <th>ข้อความ</th>
            </tr>
          </thead>
          <tbody>
            {alerts.slice((page - 1) * limit, page * limit).map((alert, i) => (
              <tr key={`${alert.mcuId}-${alert.createdAt}-${i}`}>
                <td className="whitespace-nowrap">
                  {formatLegacyDateTime(alert.createdAt)}
                </td>
                {showDevice && (
                  <td>
                    <Link
                      href={legacyDevicePath(alert.mcuId)}
                      className="link link-primary"
                    >
                      {alert.device?.name ?? alert.mcuId}
                    </Link>
                    <span className="block text-xs text-base-content/60">
                      {[alert.device?.wardName, alert.device?.hospitalName]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </td>
                )}
                <td>{alert.probe ?? '-'}</td>
                <td className="break-words">{alert.message ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        limit={limit}
        totalItems={alerts.length}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next)
          setPage(1)
        }}
      />
    </div>
  )
}
