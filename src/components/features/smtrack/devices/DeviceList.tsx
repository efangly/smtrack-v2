'use client'

import { useEffect, useMemo, useState } from 'react'
import { LayoutGrid, List, Search } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import { Pagination } from '@/components/ui/Pagination'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { useDevices } from '@/hooks/useDevices'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { usePaginationParams } from '@/hooks/usePaginationParams'
import { sortedDepartments, useTenants } from '@/hooks/useTenants'
import { tenantLabel } from '@/lib/api/tenants'

import { DeviceCard } from './DeviceCard'
import { DeviceRow } from './DeviceRow'

type StatusFilter = 'all' | 'online' | 'offline'
type ViewMode = 'list' | 'grid'

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'online', label: 'ออนไลน์' },
  { value: 'offline', label: 'ออฟไลน์' },
]

const ALL = 'all'

export function DeviceList() {
  const [keyword, setKeyword] = useState('')
  // debounce คำค้นก่อนยิง request จริง — search ตอนนี้เป็น server-side (?search=)
  // ไม่ debounce แล้วทุก keystroke จะยิง fetchAllPages ใหม่ทั้งชุด
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword.trim()), 300)
    return () => clearTimeout(timer)
  }, [keyword])

  const {
    data: devices,
    isLoading,
    isError,
  } = useDevices({ search: debouncedKeyword || undefined })
  const { tenants, tenantById, departmentById } = useTenants()
  const { data: me } = useCurrentUser()
  const [status, setStatus] = useState<StatusFilter>('all')
  const [tenantId, setTenantId] = useState(ALL)
  const [departmentId, setDepartmentId] = useState(ALL)
  const [view, setView] = useState<ViewMode>('list')
  const { page, limit, setPage, setLimit } = usePaginationParams()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const selectedTenant = tenantById.get(tenantId)
  const departmentOptions = useMemo(
    () => sortedDepartments(selectedTenant),
    [selectedTenant],
  )
  // ยังไม่เลือก tenant ให้ใช้คำเรียกของ tenant ตัวเอง
  const labelSource = selectedTenant ?? me?.tenant
  const tenantWord = tenantLabel(labelSource, 'tenant')
  const departmentWord = tenantLabel(labelSource, 'department')

  const tenantSelectOptions = useMemo(
    () => [
      { value: ALL, label: 'ALL' },
      ...tenants.map((tenant) => ({ value: tenant.id, label: tenant.name })),
    ],
    [tenants],
  )
  const departmentSelectOptions = useMemo(
    () => [
      { value: ALL, label: 'ALL' },
      ...departmentOptions.map((department) => ({
        value: department.id,
        label: department.name,
      })),
    ],
    [departmentOptions],
  )

  function handleTenantChange(nextTenantId: string) {
    setTenantId(nextTenantId)
    const first = sortedDepartments(tenantById.get(nextTenantId))[0]
    setDepartmentId(first?.id ?? ALL)
  }

  // keyword ถูกส่งเป็น ?search= ไปกรองที่ backend แล้ว (ดู useDevices ด้านบน) — เหลือแค่
  // status/tenant/department ที่ filter ฝั่ง client
  const filtered = devices
    ? devices.filter((device) => {
        if (status === 'online' && !device.online) return false
        if (status === 'offline' && device.online) return false

        if (departmentId !== ALL) return device.departmentId === departmentId
        if (tenantId !== ALL) {
          const owner =
            device.tenantId ??
            departmentById.get(device.departmentId)?.tenantId
          return owner === tenantId
        }

        return true
      })
    : []

  // เปลี่ยนตัวกรอง/คำค้นแล้วต้องกลับไปหน้า 1 เสมอ ไม่งั้นอาจค้างอยู่หน้าที่เกินผลลัพธ์ใหม่
  useEffect(() => {
    if (page !== 1) setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKeyword, status, tenantId, departmentId])

  // sync ตัวกรอง department ขึ้น URL (ไม่แตะ page/limit ที่ sync ผ่าน usePaginationParams
  // อยู่แล้ว): ไม่เลือก tenant = ไม่ส่ง, เลือก tenant แต่ department เป็น ALL =
  // ส่งทุก department ของ tenant นั้นเป็น query ซ้ำ key เดียวกัน, เลือกเจาะจง = ส่งค่าเดียว
  useEffect(() => {
    const params = new URLSearchParams(searchParams)
    params.delete('departmentId')

    if (tenantId !== ALL) {
      if (departmentId === ALL) {
        departmentOptions.forEach((department) =>
          params.append('departmentId', department.id),
        )
      } else {
        params.set('departmentId', departmentId)
      }
    }

    const query = params.toString()
    if (query === searchParams.toString()) return

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }, [tenantId, departmentId, departmentOptions, router, pathname, searchParams])

  const totalItems = filtered.length
  const paged = filtered.slice((page - 1) * limit, (page - 1) * limit + limit)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((row) => (
          <span key={row} className="skeleton h-10 w-full" />
        ))}
      </div>
    )
  }

  if (isError) {
    return <p className="text-error">ไม่สามารถโหลดรายการอุปกรณ์ได้</p>
  }

  // ต่างจาก filtered.length===0 ด้านล่าง (ไม่พบผลลัพธ์จาก search/filter) เคสนี้คือ
  // ไม่มีอุปกรณ์เลยในระบบจริง ๆ — เช็คเฉพาะตอนไม่มีคำค้นด้วย เพราะตอนนี้ search เป็น
  // server-side แล้ว devices ว่างเปล่าได้จากการค้นหาไม่เจอเช่นกัน ไม่ใช่แค่ระบบไม่มีข้อมูล
  if (!debouncedKeyword && (!devices || devices.length === 0)) {
    return <p className="text-base-content/60">ยังไม่มีอุปกรณ์ในระบบ</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="input input-sm input-bordered flex w-full items-center gap-2 sm:max-w-xs">
          <Search className="h-4 w-4 opacity-50" aria-hidden="true" />
          <input
            type="search"
            className="grow"
            placeholder="ค้นหา serial / ชื่ออุปกรณ์ / จุดติดตั้ง"
            aria-label="ค้นหาอุปกรณ์"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>

        <SearchableSelect
          className="w-full sm:w-56"
          ariaLabel={`กรองตาม${tenantWord}`}
          options={tenantSelectOptions}
          value={tenantId}
          onChange={handleTenantChange}
        />

        <SearchableSelect
          className="w-full sm:w-48"
          ariaLabel={`กรองตาม${departmentWord}`}
          options={departmentSelectOptions}
          value={departmentId}
          disabled={tenantId === ALL}
          onChange={setDepartmentId}
        />

        <div role="group" aria-label="กรองตามสถานะ" className="join self-start">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`btn join-item btn-sm ${
                status === filter.value ? 'btn-active btn-primary' : ''
              }`}
              aria-pressed={status === filter.value}
              onClick={() => setStatus(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div role="group" aria-label="สลับมุมมอง" className="join self-start">
          <button
            type="button"
            className={`btn join-item btn-sm ${view === 'list' ? 'btn-active btn-primary' : ''}`}
            aria-pressed={view === 'list'}
            aria-label="มุมมองรายการ"
            onClick={() => setView('list')}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`btn join-item btn-sm ${view === 'grid' ? 'btn-active btn-primary' : ''}`}
            aria-pressed={view === 'grid'}
            aria-label="มุมมองการ์ด"
            onClick={() => setView('grid')}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-base-content/60">
          ไม่พบอุปกรณ์ที่ตรงกับเงื่อนไข
        </p>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {paged.map((device) => (
            <DeviceCard key={device.id} device={device} />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto scrollbar-slim">
          <table className="table-pin-rows table table-zebra">
            <thead>
              <tr>
                <th className="min-w-[120px]">Serial</th>
                <th>ชื่ออุปกรณ์</th>
                <th>Probe</th>
                <th>อุณหภูมิ/ความชื้น</th>
                <th>ประตู</th>
                <th>สัญญาณ / แบตเตอรี่</th>
                <th className="text-center">ออนไลน์</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {paged.map((device) => (
                <DeviceRow key={device.id} device={device} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        limit={limit}
        totalItems={totalItems}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />

      <p className="text-xs text-base-content/50">
        แสดง {filtered.length} จาก {devices?.length ?? 0} อุปกรณ์
      </p>
    </div>
  )
}
