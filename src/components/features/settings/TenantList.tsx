'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Map as MapIcon,
  Pencil,
  Plus,
  Search,
  Table,
  Trash2,
} from 'lucide-react'

import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { Pagination } from '@/components/ui/Pagination'
import { useHydrated } from '@/hooks/useHydrated'
import { usePaginationParams } from '@/hooks/usePaginationParams'
import { useTenantDeviceStats } from '@/hooks/useTenantDeviceStats'
import { useDeleteTenant, useSaveTenant } from '@/hooks/useTenantMutations'
import { useTenants, useTenantWords } from '@/hooks/useTenants'
import { tenantKindLabel } from '@/lib/api/tenants'
import { canDeleteTenant, canManageTenants } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

import { AuthSyncNotice } from './AuthSyncNotice'
import {
  TenantFormDialog,
  type TenantFormDialogHandle,
} from './TenantFormDialog'
import { TenantMap } from './TenantMap'
import { TenantProductBadges } from './TenantProductBadges'

type ViewMode = 'table' | 'map'

export function TenantList() {
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)
  const canManage = hydrated && canManageTenants(user)
  const canDelete = hydrated && canDeleteTenant(user)

  const { tenants, isLoading, isError } = useTenants()
  const { tenantWord, departmentWord } = useTenantWords()
  const { statsByTenantId } = useTenantDeviceStats()
  const saveTenant = useSaveTenant()
  const deleteTenant = useDeleteTenant()

  const formDialogRef = useRef<TenantFormDialogHandle>(null)
  const deleteDialogRef = useRef<ConfirmDialogHandle>(null)
  const targetIdRef = useRef<string>('')
  const [keyword, setKeyword] = useState('')
  const [view, setView] = useState<ViewMode>('table')
  const { page, limit, setPage, setLimit } = usePaginationParams()

  const filtered = useMemo(() => {
    const needle = keyword.trim().toLowerCase()
    if (!needle) return tenants

    return tenants.filter((tenant) =>
      [tenant.name, tenant.contactName, tenant.contactTel]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(needle)),
    )
  }, [tenants, keyword])

  // เปลี่ยนคำค้นแล้วต้องกลับไปหน้า 1 เสมอ ไม่งั้นอาจค้างอยู่หน้าที่เกินผลลัพธ์ใหม่
  useEffect(() => {
    if (page !== 1) setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword])

  const totalItems = filtered.length
  const paged = filtered.slice((page - 1) * limit, (page - 1) * limit + limit)

  const action: ReactNode = canManage && (
    <button
      type="button"
      className="btn btn-primary btn-sm"
      onClick={() => formDialogRef.current?.open()}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      เพิ่ม{tenantWord}
    </button>
  )
  const title = `รายการ${tenantWord}ทั้งหมด`

  if (isLoading)
    return (
      <Card title={title} action={action}>
        <span className="loading loading-spinner loading-md" />
      </Card>
    )
  if (isError)
    return (
      <Card title={title} action={action}>
        <p className="text-error">ไม่สามารถโหลดรายการ{tenantWord}ได้</p>
      </Card>
    )

  return (
    <Card title={title} action={action}>
      <div className="flex flex-col gap-3">
        <AuthSyncNotice />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="input input-sm input-bordered flex w-full items-center gap-2 sm:max-w-xs">
            <Search className="h-4 w-4 opacity-50" aria-hidden="true" />
            <input
              type="search"
              className="grow"
              placeholder={`ค้นหาชื่อ${tenantWord} / ผู้ติดต่อ`}
              aria-label={`ค้นหา${tenantWord}`}
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </label>

          <div role="group" aria-label="สลับมุมมอง" className="join self-start">
            <button
              type="button"
              className={`btn join-item btn-sm ${view === 'table' ? 'btn-active btn-primary' : ''}`}
              aria-pressed={view === 'table'}
              aria-label="มุมมองตาราง"
              onClick={() => setView('table')}
            >
              <Table className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`btn join-item btn-sm ${view === 'map' ? 'btn-active btn-primary' : ''}`}
              aria-pressed={view === 'map'}
              aria-label="มุมมองแผนที่"
              onClick={() => setView('map')}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {tenants.length === 0 ? (
          <p className="text-base-content/60">ยังไม่มี{tenantWord}ในระบบ</p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-base-content/60">
            ไม่พบ{tenantWord}ที่ตรงกับเงื่อนไข
          </p>
        ) : view === 'map' ? (
          <TenantMap
            tenants={filtered}
            statsByTenantId={statsByTenantId}
            onEditTenant={(tenant) => formDialogRef.current?.open(tenant)}
          />
        ) : (
          <div className="overflow-x-auto scrollbar-slim">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <th>ลำดับ</th>
                  <th>ชื่อ{tenantWord}</th>
                  <th>ประเภท</th>
                  <th>ระบบที่ใช้</th>
                  <th>จำนวน{departmentWord}</th>
                  <th>ผู้ติดต่อ</th>
                  {canManage && <th className="text-right">การจัดการ</th>}
                </tr>
              </thead>
              <tbody>
                {paged.map((tenant) => (
                  <tr key={tenant.id}>
                    <td>{tenant.seq}</td>
                    <td className="font-medium">{tenant.name}</td>
                    <td>{tenantKindLabel(tenant.kind)}</td>
                    <td>
                      <TenantProductBadges products={tenant.products} />
                    </td>
                    <td>{tenant.departments?.length ?? 0}</td>
                    {/* ข้อมูลติดต่ออาจมีแค่ชื่อ แค่เบอร์ หรือไม่มีเลย — ประกอบเฉพาะส่วนที่มีจริง
                      ไม่งั้นจะได้ข้อความแปลกๆ อย่าง "- (02 791 4500)" */}
                    <td>
                      {[tenant.contactName, tenant.contactTel]
                        .filter(Boolean)
                        .join(' · ') || '-'}
                    </td>
                    {canManage && (
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            aria-label={`แก้ไข ${tenant.name}`}
                            onClick={() => formDialogRef.current?.open(tenant)}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-error"
                              aria-label={`ลบ ${tenant.name}`}
                              onClick={() => {
                                targetIdRef.current = tenant.id
                                deleteDialogRef.current?.showModal()
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {view === 'table' && (
          <Pagination
            page={page}
            limit={limit}
            totalItems={totalItems}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        )}

        <TenantFormDialog
          ref={formDialogRef}
          isSubmitting={saveTenant.isPending}
          onSubmit={(id, dto) => saveTenant.mutate({ id, dto })}
        />

        <ConfirmDialog
          ref={deleteDialogRef}
          title={`ยืนยันลบ${tenantWord}`}
          description={`ลบได้เฉพาะรายการที่ไม่มีผู้ใช้และ${departmentWord}เหลืออยู่`}
          confirmLabel="ลบ"
          isLoading={deleteTenant.isPending}
          onConfirm={() => deleteTenant.mutate(targetIdRef.current)}
        />
      </div>
    </Card>
  )
}
