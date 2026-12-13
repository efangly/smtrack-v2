'use client'

import { useRef } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'

import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { useHydrated } from '@/hooks/useHydrated'
import {
  useDeleteDepartment,
  useSaveDepartment,
} from '@/hooks/useTenantMutations'
import { sortedDepartments, useTenants } from '@/hooks/useTenants'
import { tenantLabel } from '@/lib/api/tenants'
import { canManageDepartments } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

import {
  DepartmentFormDialog,
  type DepartmentFormDialogHandle,
} from './DepartmentFormDialog'

export function TenantDepartmentsSection({ tenantId }: { tenantId: string }) {
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)
  const canManage = hydrated && canManageDepartments(user)

  const { tenantById, isLoading } = useTenants()
  const tenant = tenantById.get(tenantId)
  const departments = sortedDepartments(tenant)
  const word = tenantLabel(tenant, 'department')
  const saveDepartment = useSaveDepartment(tenantId)
  const deleteDepartment = useDeleteDepartment()

  const formDialogRef = useRef<DepartmentFormDialogHandle>(null)
  const deleteDialogRef = useRef<ConfirmDialogHandle>(null)
  const targetIdRef = useRef<string>('')

  return (
    <div className="flex flex-col gap-3">
      <div className="divider my-0">รายการ{word}</div>

      <div className="flex items-center justify-between">
        <span className="text-sm text-base-content/60">
          {departments.length} {word}
        </span>
        {canManage && (
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => formDialogRef.current?.open()}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            เพิ่ม{word}
          </button>
        )}
      </div>

      {isLoading ? (
        <span className="loading loading-spinner loading-sm" />
      ) : departments.length === 0 ? (
        <p className="text-sm text-base-content/60">ยังไม่มี{word}</p>
      ) : (
        <div className="overflow-x-auto scrollbar-slim">
          <table className="table table-zebra table-xs">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>ชื่อ{word}</th>
                {canManage && <th className="text-right">การจัดการ</th>}
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department.id}>
                  <td>{department.seq}</td>
                  <td className="font-medium">{department.name}</td>
                  {canManage && (
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          aria-label={`แก้ไข ${department.name}`}
                          onClick={() =>
                            formDialogRef.current?.open(department)
                          }
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          aria-label={`ลบ ${department.name}`}
                          onClick={() => {
                            targetIdRef.current = department.id
                            deleteDialogRef.current?.showModal()
                          }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DepartmentFormDialog
        ref={formDialogRef}
        word={word}
        isSubmitting={saveDepartment.isPending}
        onSubmit={(id, name) => saveDepartment.mutate({ id, name })}
      />

      <ConfirmDialog
        ref={deleteDialogRef}
        title={`ยืนยันลบ${word}`}
        description="ผู้ใช้และอุปกรณ์ที่อ้างถึงรายการนี้อาจได้รับผลกระทบ"
        confirmLabel="ลบ"
        isLoading={deleteDepartment.isPending}
        onConfirm={() => deleteDepartment.mutate(targetIdRef.current)}
      />
    </div>
  )
}
