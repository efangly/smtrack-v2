'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Search } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Pagination } from '@/components/ui/Pagination'
import { useLatestTelemetry } from '@/hooks/useLatestTelemetry'
import type { ProductDevices } from '@/hooks/useOverviewDevices'
import { useTenants, useTenantWords } from '@/hooks/useTenants'
import { PRODUCT_LABELS, type ProductId } from '@/lib/products'
import {
  needsAttention,
  sortOverview,
  type OverviewDevice,
} from '@/lib/products/overview'
import { formatDateTime } from '@/lib/utils'

type ProductFilter = ProductId | 'all'

const CONNECTIVITY = {
  live: { tone: 'success', label: 'ติดต่ออยู่' },
  stale: { tone: 'warning', label: 'รอเช็คอิน' },
  lost: { tone: 'error', label: 'ติดต่อไม่ได้' },
  unknown: { tone: 'neutral', label: 'ไม่ทราบ' },
} as const

/** อุณหภูมิต้องมีเวลาของข้อมูลกำกับเสมอ */
function Reading({ temp, time }: { temp: number | null; time: string | null }) {
  if (temp === null) return <span className="text-base-content/50">—</span>
  return (
    <>
      <span className="tabular-nums">{temp.toFixed(2)}°C</span>
      <span className="block text-xs text-base-content/60">
        {time ?? 'ไม่ทราบเวลา'}
      </span>
    </>
  )
}

// `/log/devices` ไม่มีอุณหภูมิ จึงดึงเฉพาะแถวที่กำลังแสดง
function SmtrackReading({ id }: { id: string }) {
  const { data } = useLatestTelemetry(id)
  return (
    <Reading
      temp={data?.tempDisplay ?? null}
      time={data ? formatDateTime(data.sendTime) : null}
    />
  )
}

function Row({ device }: { device: OverviewDevice }) {
  const { departmentById, tenantById } = useTenants()
  const connectivity = CONNECTIVITY[device.connectivity]
  return (
    <tr className="hover:bg-primary/5">
      <td>
        <Link href={device.path} className="link link-primary font-medium">
          {device.name}
        </Link>
      </td>
      <td className="whitespace-nowrap">{PRODUCT_LABELS[device.product]}</td>
      <td>
        {departmentById.get(device.departmentId)?.name ?? '-'}
        <span className="block text-xs text-base-content/60">
          {tenantById.get(device.tenantId)?.name}
        </span>
      </td>
      <td className="whitespace-nowrap">
        {device.product === 'smtrack' ? (
          <SmtrackReading id={device.id} />
        ) : (
          <Reading temp={device.currentTemp} time={device.lastSeenLabel} />
        )}
      </td>
      <td>
        <div className="flex flex-wrap gap-1">
          <Badge tone={connectivity.tone}>{connectivity.label}</Badge>
          {device.alarm === 'active' && <Badge tone="error">มีเตือน</Badge>}
        </div>
      </td>
    </tr>
  )
}

export function OverviewDeviceTable({
  sources,
}: {
  sources: ProductDevices[]
}) {
  const [keyword, setKeyword] = useState('')
  const [product, setProduct] = useState<ProductFilter>('all')
  const [problemsOnly, setProblemsOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const term = keyword.trim().toLowerCase()
  const rows = sortOverview(sources.flatMap((source) => source.devices)).filter(
    (device) =>
      (product === 'all' || device.product === product) &&
      (!problemsOnly || needsAttention(device)) &&
      (!term || device.searchText.includes(term)),
  )
  // จำนวนแถวหดจาก refetch ได้ ต้องไม่ค้างอยู่หน้าที่ไม่มีแล้ว
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / limit)))
  const paged = rows.slice((current - 1) * limit, current * limit)
  const { departmentWord } = useTenantWords()
  const loading = sources.some((source) => source.isLoading)
  const failed = sources.filter((source) => source.isError)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="input input-sm input-bordered flex w-full items-center gap-2 sm:max-w-xs">
          <Search className="h-4 w-4 opacity-50" aria-hidden="true" />
          <input
            type="search"
            className="grow"
            placeholder="ค้นหาชื่อ / serial"
            aria-label="ค้นหาอุปกรณ์ทุกระบบ"
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <select
          className="select select-sm select-bordered w-auto"
          aria-label="กรองตามระบบ"
          value={product}
          onChange={(event) => {
            setProduct(event.target.value as ProductFilter)
            setPage(1)
          }}
        >
          <option value="all">ทุกระบบ</option>
          {sources.map((source) => (
            <option key={source.product} value={source.product}>
              {PRODUCT_LABELS[source.product]}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={problemsOnly}
            onChange={(event) => {
              setProblemsOnly(event.target.checked)
              setPage(1)
            }}
          />
          เฉพาะที่ผิดปกติ
        </label>
        {loading && <span className="loading loading-spinner loading-sm" />}
      </div>

      {failed.length > 0 && (
        <p role="alert" className="text-sm text-warning">
          ข้อมูลไม่ครบ: โหลด{' '}
          {failed.map((source) => PRODUCT_LABELS[source.product]).join(', ')}{' '}
          ไม่สำเร็จ
        </p>
      )}

      {rows.length === 0 ? (
        !loading && (
          <p className="py-6 text-center text-base-content/60">ไม่พบอุปกรณ์</p>
        )
      ) : (
        <div className="scrollbar-slim overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>อุปกรณ์</th>
                <th>ระบบ</th>
                <th>{departmentWord}</th>
                <th>อุณหภูมิล่าสุด</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((device) => (
                <Row key={device.key} device={device} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={current}
        limit={limit}
        totalItems={rows.length}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next)
          setPage(1)
        }}
      />
    </div>
  )
}
