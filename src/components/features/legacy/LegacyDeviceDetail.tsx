'use client'

import Link from 'next/link'

import { Card } from '@/components/ui/Card'
import {
  useLegacyDevice,
  useLegacyDeviceAlerts,
} from '@/hooks/useLegacyQueries'
import { useTenants, useTenantWords } from '@/hooks/useTenants'
import { formatLegacyDateTime } from '@/lib/api/legacy/time'
import { ApiError } from '@/lib/apiClient'

import { LegacyAlertTable } from './LegacyAlertTable'
import { LegacyGraphCard } from './LegacyGraphCard'
import { LegacyOnlineBadge, LegacyTemperature } from './LegacyReading'

export function LegacyDeviceDetail({ sn }: { sn: string }) {
  const { data: device, isLoading, error } = useLegacyDevice(sn)
  const alerts = useLegacyDeviceAlerts(sn)
  const { tenantById } = useTenants()
  const { tenantWord, departmentWord } = useTenantWords(
    tenantById.get(device?.hospital ?? ''),
  )

  if (isLoading) return <span className="loading loading-spinner loading-lg" />
  // ข้อมูลเดิมยังแสดงต่อได้ถ้า refetch รอบหลังพลาด
  if (!device) {
    const notFound = error instanceof ApiError && error.statusCode === 404
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <h2 className="text-xl font-semibold">
          {notFound ? 'ไม่พบอุปกรณ์นี้' : 'ไม่สามารถโหลดข้อมูลอุปกรณ์ได้'}
        </h2>
        <Link href="/legacy/devices" className="btn btn-primary">
          กลับไปรายการอุปกรณ์
        </Link>
      </div>
    )
  }

  const log = device.log[0]
  const rows: [string, React.ReactNode][] = [
    ['อุณหภูมิล่าสุด', <LegacyTemperature key="temp" device={device} />],
    ['ข้อมูลล่าสุดเมื่อ', log ? formatLegacyDateTime(log.createdAt) : '—'],
    ['ประตู', log ? (log.door ? 'เปิด' : 'ปิด') : '—'],
    ['ปลั๊ก', log ? (log.plugin ? 'เสียบ' : 'ถอด') : '—'],
    [
      'อินเทอร์เน็ต',
      log ? (log.internet ? 'เชื่อมต่อ' : 'ขาดการเชื่อมต่อ') : '—',
    ],
    ['เกณฑ์อุณหภูมิ', `${device.minTemp} – ${device.maxTemp}°C`],
    [departmentWord, device.wardName ?? '-'],
    [tenantWord, device.hospitalName ?? '-'],
    ['Serial', device.sn],
  ]

  return (
    <div className="flex flex-col gap-6">
      <Card
        title={device.name}
        action={<LegacyOnlineBadge online={device.online} />}
      >
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-base-content/60">{label}</dt>
              <dd className="font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <LegacyGraphCard
        sn={sn}
        minTemp={device.minTemp}
        maxTemp={device.maxTemp}
      />

      <Card title="การแจ้งเตือนล่าสุดของเครื่องนี้">
        {alerts.isLoading ? (
          <span className="loading loading-spinner loading-md" />
        ) : alerts.isError ? (
          <p className="text-error">ไม่สามารถโหลดการแจ้งเตือนได้</p>
        ) : (
          <LegacyAlertTable alerts={alerts.data ?? []} />
        )}
      </Card>
    </div>
  )
}
