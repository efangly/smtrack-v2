'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { Plus, Search } from 'lucide-react'

import { Pagination } from '@/components/ui/Pagination'
import { useCanManageMcold } from '@/hooks/useCanManageMcold'
import { useMcoldDevices } from '@/hooks/useMcoldQueries'
import { useTenants } from '@/hooks/useTenants'
import { mcoldDevicePath } from '@/lib/products'
import { formatDateTime } from '@/lib/utils'

import {
  McoldDeviceFormDialog,
  type McoldDeviceFormDialogHandle,
} from './McoldDeviceFormDialog'
import { McoldConnectivityBadge, McoldTemperature } from './McoldReading'

export function McoldDeviceList() {
  const { data, isLoading } = useMcoldDevices()
  const { departmentById } = useTenants()
  const [keyword, setKeyword] = useState('')
  const [requested, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const canManage = useCanManageMcold()
  const formRef = useRef<McoldDeviceFormDialogHandle>(null)

  const toolbar = canManage && (
    <>
      <button
        type="button"
        className="btn btn-sm btn-primary self-start"
        onClick={() => formRef.current?.open()}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        ลงทะเบียนอุปกรณ์
      </button>
      <McoldDeviceFormDialog ref={formRef} />
    </>
  )

  if (isLoading) return <span className="loading loading-spinner loading-md" />
  if (!data) {
    return <p className="text-error">ไม่สามารถโหลดรายการอุปกรณ์ได้</p>
  }
  if (data.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <p className="text-base-content/60">ยังไม่มีอุปกรณ์ mCOLD</p>
      </div>
    )
  }

  // API ไม่มีการค้นหา จึงกรองที่ client
  const needle = keyword.trim().toLowerCase()
  const filtered = data.filter((device) =>
    [device.sn, device.name, device.location].some((value) =>
      value.toLowerCase().includes(needle),
    ),
  )
  const page = Math.min(
    requested,
    Math.max(1, Math.ceil(filtered.length / limit)),
  )

  return (
    <div className="flex flex-col gap-4">
      {toolbar}
      <label className="input input-sm input-bordered flex w-full items-center gap-2 sm:max-w-xs">
        <Search className="h-4 w-4 opacity-50" aria-hidden="true" />
        <input
          type="search"
          className="grow"
          placeholder="ค้นหา serial / ชื่อ / สถานที่"
          aria-label="ค้นหาอุปกรณ์"
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setPage(1)
          }}
        />
      </label>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-base-content/60">ไม่พบอุปกรณ์</p>
      ) : (
        <div className="scrollbar-slim overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Serial</th>
                <th>ชื่ออุปกรณ์</th>
                <th>สังกัด</th>
                <th>อุณหภูมิ</th>
                <th>แบตเตอรี่</th>
                <th>Trip</th>
                <th>ติดต่อล่าสุด</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {filtered
                .slice((page - 1) * limit, page * limit)
                .map((device) => (
                  <tr key={device.sn} className="hover:bg-primary/5">
                    <td className="whitespace-nowrap">
                      <Link
                        href={mcoldDevicePath(device.sn)}
                        className="link link-primary font-mono"
                      >
                        {device.sn}
                      </Link>
                    </td>
                    <td className="font-medium">{device.name || '-'}</td>
                    <td>
                      {departmentById.get(device.department_id)?.name ?? '-'}
                    </td>
                    <td className="whitespace-nowrap">
                      <McoldTemperature device={device} />
                    </td>
                    <td>
                      {device.last_status?.power
                        ? `${device.last_status.power.soc}%`
                        : '—'}
                    </td>
                    <td>
                      {device.last_status?.trip?.active ? 'กำลังบันทึก' : '—'}
                    </td>
                    <td className="whitespace-nowrap">
                      {device.last_seen_at
                        ? formatDateTime(device.last_seen_at)
                        : '—'}
                    </td>
                    <td>
                      <McoldConnectivityBadge device={device} />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        limit={limit}
        totalItems={filtered.length}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next)
          setPage(1)
        }}
      />
    </div>
  )
}
