'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'

import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { Pagination } from '@/components/ui/Pagination'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useHydrated } from '@/hooks/useHydrated'
import { useDeleteLegacyDevice } from '@/hooks/useLegacyMutations'
import { useLegacyDevices } from '@/hooks/useLegacyQueries'
import { usePaginationParams } from '@/hooks/usePaginationParams'
import { sortedDepartments, useTenants } from '@/hooks/useTenants'
import { formatLegacyDateTime } from '@/lib/api/legacy/time'
import {
  LEGACY_WRITES_DISABLED_MESSAGE,
  legacyWritesEnabled,
} from '@/lib/api/legacy/writes'
import { tenantLabel } from '@/lib/api/tenants'
import { canManageService } from '@/lib/permissions'
import { legacyDevicePath } from '@/lib/products'
import { useAuthStore } from '@/store/useAuthStore'

import {
  LegacyDeviceFormDialog,
  type LegacyDeviceFormDialogHandle,
} from './LegacyDeviceFormDialog'
import { LegacyOnlineBadge, LegacyTemperature } from './LegacyReading'

const ALL = 'all'

export function LegacyDeviceList() {
  const { page, limit, setPage, setLimit } = usePaginationParams()
  const [keyword, setKeyword] = useState('')
  const [filter, setFilter] = useState('')
  const [tenantId, setTenantId] = useState(ALL)
  const [departmentId, setDepartmentId] = useState(ALL)

  useEffect(() => {
    const next = keyword.trim()
    if (next === filter) return
    const timer = setTimeout(() => {
      setFilter(next)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [keyword, filter, setPage])

  // hospital/ward ของ legacy ใช้ id เดียวกับ tenant/department ของ auth
  const ward =
    departmentId !== ALL
      ? departmentId
      : tenantId !== ALL
        ? tenantId
        : undefined
  const { data, isLoading, isError } = useLegacyDevices({
    filter: filter || undefined,
    ward,
    page,
    perpage: limit,
  })

  const { tenants, tenantById } = useTenants()
  const { data: me } = useCurrentUser()
  const tenant = tenantById.get(tenantId)
  const tenantWord = tenantLabel(tenant ?? me?.tenant, 'tenant')
  const departmentWord = tenantLabel(tenant ?? me?.tenant, 'department')

  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  const canManage = hydrated && canManageService(payload)
  const writable = legacyWritesEnabled()
  const remove = useDeleteLegacyDevice()
  const formRef = useRef<LegacyDeviceFormDialogHandle>(null)
  const confirmRef = useRef<ConfirmDialogHandle>(null)
  const [removing, setRemoving] = useState('')

  return (
    <div className="flex flex-col gap-4">
      {canManage && !writable && (
        <p className="text-xs text-base-content/60">
          {LEGACY_WRITES_DISABLED_MESSAGE}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="input input-sm input-bordered flex w-full items-center gap-2 sm:max-w-xs">
          <Search className="h-4 w-4 opacity-50" aria-hidden="true" />
          <input
            type="search"
            className="grow"
            placeholder="ค้นหา serial / ชื่ออุปกรณ์"
            aria-label="ค้นหาอุปกรณ์"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <SearchableSelect
          className="w-full sm:w-56"
          ariaLabel={`กรองตาม${tenantWord}`}
          options={[
            { value: ALL, label: 'ALL' },
            ...tenants.map((item) => ({ value: item.id, label: item.name })),
          ]}
          value={tenantId}
          onChange={(value) => {
            setTenantId(value)
            setDepartmentId(ALL)
            setPage(1)
          }}
        />
        <SearchableSelect
          className="w-full sm:w-48"
          ariaLabel={`กรองตาม${departmentWord}`}
          options={[
            { value: ALL, label: 'ALL' },
            ...sortedDepartments(tenant).map((item) => ({
              value: item.id,
              label: item.name,
            })),
          ]}
          value={departmentId}
          disabled={tenantId === ALL}
          onChange={(value) => {
            setDepartmentId(value)
            setPage(1)
          }}
        />
        {canManage && (
          <button
            type="button"
            className="btn btn-sm btn-primary sm:ml-auto"
            disabled={!writable}
            onClick={() => formRef.current?.open()}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            เพิ่มอุปกรณ์
          </button>
        )}
      </div>

      {isLoading ? (
        <span className="loading loading-spinner loading-md" />
      ) : isError || !data ? (
        <p className="text-error">ไม่สามารถโหลดรายการอุปกรณ์ได้</p>
      ) : data.devices.length === 0 ? (
        <p className="py-6 text-center text-base-content/60">ไม่พบอุปกรณ์</p>
      ) : (
        <div className="scrollbar-slim overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Serial</th>
                <th>ชื่ออุปกรณ์</th>
                <th>{departmentWord}</th>
                <th>{tenantWord}</th>
                <th>อุณหภูมิ</th>
                <th>ประตู</th>
                <th>ปลั๊ก</th>
                <th>ข้อมูลล่าสุด</th>
                <th>สถานะ</th>
                {canManage && <th className="text-right">การจัดการ</th>}
              </tr>
            </thead>
            <tbody>
              {data.devices.map((device) => {
                const log = device.log[0]
                return (
                  <tr key={device.id} className="hover:bg-primary/5">
                    <td className="whitespace-nowrap">
                      <Link
                        href={legacyDevicePath(device.sn)}
                        className="link link-primary font-mono"
                      >
                        {device.sn}
                      </Link>
                    </td>
                    <td className="font-medium">{device.name}</td>
                    <td>{device.wardName ?? '-'}</td>
                    <td>{device.hospitalName ?? '-'}</td>
                    <td className="whitespace-nowrap">
                      <LegacyTemperature device={device} />
                    </td>
                    <td>{log ? (log.door ? 'เปิด' : 'ปิด') : '—'}</td>
                    <td>{log ? (log.plugin ? 'เสียบ' : 'ถอด') : '—'}</td>
                    <td className="whitespace-nowrap">
                      {log ? formatLegacyDateTime(log.createdAt) : '—'}
                    </td>
                    <td>
                      <LegacyOnlineBadge online={device.online} />
                    </td>
                    {canManage && (
                      <td className="text-right whitespace-nowrap">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          aria-label={`แก้ไข ${device.sn}`}
                          disabled={!writable}
                          onClick={() => formRef.current?.open(device)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          aria-label={`ลบ ${device.sn}`}
                          disabled={!writable || remove.isPending}
                          onClick={() => {
                            setRemoving(device.sn)
                            confirmRef.current?.showModal()
                          }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        limit={limit}
        totalItems={data?.total ?? 0}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />

      {canManage && (
        <>
          <LegacyDeviceFormDialog ref={formRef} />
          <ConfirmDialog
            ref={confirmRef}
            title="ยืนยันลบอุปกรณ์"
            description={`ลบอุปกรณ์ ${removing} ออกจากระบบ กู้คืนไม่ได้ (ลบไม่ได้ถ้ายังมีข้อมูลที่บันทึกไว้)`}
            confirmLabel="ลบ"
            onConfirm={() => remove.mutate(removing)}
          />
        </>
      )}
    </div>
  )
}
