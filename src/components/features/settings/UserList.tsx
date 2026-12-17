'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react'

import { useTenantWords } from '@/hooks/useTenants'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { Pagination } from '@/components/ui/Pagination'
import { useCreateUser } from '@/hooks/useCreateUser'
import { useDeleteUser } from '@/hooks/useDeleteUser'
import { usePaginationParams } from '@/hooks/usePaginationParams'
import { useResetPassword } from '@/hooks/useResetPassword'
import { useRoles } from '@/hooks/useRoles'
import { useUpdateUser } from '@/hooks/useUpdateUser'
import { useUsers } from '@/hooks/useUsers'
import type { User } from '@/lib/api/users'
import { resolveApiImageUrl } from '@/lib/imageUrl'
import { canAssignTier, canManageUsers, roleTier } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'
import { useHydrated } from '@/hooks/useHydrated'
import { roleLabel } from '@/types/auth'

import { AuthSyncNotice } from './AuthSyncNotice'
import {
  ResetPasswordDialog,
  type ResetPasswordDialogHandle,
} from './ResetPasswordDialog'
import { UserFormDialog, type UserFormDialogHandle } from './UserFormDialog'

function departmentNames(user: User): string {
  return (user.departments ?? []).map((d) => d.name).join(', ')
}

export function UserList() {
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)
  const canManage = hydrated && canManageUsers(user)
  const currentUserId = user?.id

  const { data: users, isLoading, isError } = useUsers()
  const { tenantWord, departmentWord } = useTenantWords()
  const createUser = useCreateUser()
  const updateUser = useUpdateUser()
  const deleteUser = useDeleteUser()
  const resetPassword = useResetPassword()
  // ADMIN เห็นเฉพาะ tenant ตัวเอง catalogue ชุดเดียวจึงพอตัดสิน role ceiling ของทุกแถว
  const { data: catalogue } = useRoles(
    canManage ? (user?.tenantKind ?? '') : '',
  )

  // แก้/ลบได้เฉพาะคนที่ role อยู่ใต้เพดานของเรา — ยกเว้นบัญชีตัวเองที่แก้ได้เสมอ
  const canModify = (target: User) =>
    target.id === user?.id ||
    canAssignTier(user, roleTier(target.role, catalogue ?? []))

  const formDialogRef = useRef<UserFormDialogHandle>(null)
  const resetDialogRef = useRef<ResetPasswordDialogHandle>(null)
  const deleteDialogRef = useRef<ConfirmDialogHandle>(null)
  const targetIdRef = useRef<string>('')

  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const { page, limit, setPage, setLimit } = usePaginationParams()

  const filtered = useMemo(() => {
    if (!users) return []
    const needle = keyword.trim().toLowerCase()

    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false
      if (!needle) return true

      return [
        user.username,
        user.display,
        user.tenant?.name,
        ...(user.departments ?? []).map((department) => department.name),
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(needle))
    })
  }, [users, keyword, roleFilter])

  const roleOptions = useMemo(
    () => [...new Set((users ?? []).map((item) => item.role))].sort(),
    [users],
  )

  // เปลี่ยนตัวกรองแล้วต้องกลับไปหน้า 1 เสมอ ไม่งั้นอาจค้างอยู่หน้าที่เกินผลลัพธ์ใหม่
  useEffect(() => {
    if (page !== 1) setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, roleFilter])

  const totalItems = filtered.length
  const paged = filtered.slice((page - 1) * limit, (page - 1) * limit + limit)

  const action: ReactNode = canManage && (
    <button
      type="button"
      className="btn btn-primary btn-sm"
      onClick={() => formDialogRef.current?.open()}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      เพิ่มผู้ใช้
    </button>
  )
  const title = 'รายการผู้ใช้งานทั้งหมด'
  const description =
    'ขอบเขตข้อมูลที่เห็นถูกจำกัดตามสิทธิ์ของบัญชีที่ใช้งานอยู่'

  if (isLoading)
    return (
      <Card title={title} description={description} action={action}>
        <span className="loading loading-spinner loading-md" />
      </Card>
    )
  if (isError)
    return (
      <Card title={title} description={description} action={action}>
        <p className="text-error">ไม่สามารถโหลดรายการผู้ใช้ได้</p>
      </Card>
    )

  return (
    <Card title={title} description={description} action={action}>
      <div className="flex flex-col gap-3">
        <AuthSyncNotice />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="input input-sm input-bordered flex w-full items-center gap-2 sm:max-w-xs">
            <Search className="h-4 w-4 opacity-50" aria-hidden="true" />
            <input
              type="search"
              className="grow"
              placeholder={`ค้นหาชื่อผู้ใช้ / ${departmentWord}`}
              aria-label="ค้นหาผู้ใช้"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </label>

          <select
            className="select select-sm select-bordered"
            aria-label="กรองตามสิทธิ์"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="all">ทุกสิทธิ์</option>
            {roleOptions.map((option) => (
              <option key={option} value={option}>
                {roleLabel(option)}
              </option>
            ))}
          </select>
        </div>

        {!users || users.length === 0 ? (
          <p className="text-base-content/60">ยังไม่มีผู้ใช้ในระบบ</p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-base-content/60">
            ไม่พบผู้ใช้ที่ตรงกับเงื่อนไข
          </p>
        ) : (
          <div className="overflow-x-auto scrollbar-slim">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <th>ชื่อผู้ใช้</th>
                  <th>ชื่อที่แสดง</th>
                  <th>สิทธิ์</th>
                  <th>{tenantWord}</th>
                  <th>{departmentWord}</th>
                  <th>สถานะ</th>
                  {canManage && <th className="text-right">การจัดการ</th>}
                </tr>
              </thead>
              <tbody>
                {paged.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <Avatar
                          src={resolveApiImageUrl(user.pic)}
                          alt={user.display ?? user.username}
                          size={32}
                        />
                        <span className="font-mono">{user.username}</span>
                      </div>
                    </td>
                    <td>{user.display || '-'}</td>
                    <td>{roleLabel(user.role)}</td>
                    <td>{user.tenant?.name ?? '-'}</td>
                    <td title={departmentNames(user)}>
                      <span className="line-clamp-2">
                        {departmentNames(user) || '-'}
                      </span>
                    </td>
                    <td>
                      <Badge tone={user.status ? 'success' : 'neutral'}>
                        {user.status ? 'ใช้งาน' : 'ปิดใช้งาน'}
                      </Badge>
                    </td>
                    {canManage && (
                      <td className="text-right">
                        {canModify(user) && (
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`แก้ไข ${user.username}`}
                              onClick={() => formDialogRef.current?.open(user)}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            {/* บัญชีตัวเองเปลี่ยนรหัสที่หน้าบัญชี และลบตัวเองไม่ได้ */}
                            {user.id !== currentUserId && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs"
                                  aria-label={`รีเซ็ตรหัสผ่าน ${user.username}`}
                                  onClick={() =>
                                    resetDialogRef.current?.open(user.username)
                                  }
                                >
                                  <KeyRound
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs text-error"
                                  aria-label={`ลบ ${user.username}`}
                                  onClick={() => {
                                    targetIdRef.current = user.id
                                    deleteDialogRef.current?.showModal()
                                  }}
                                >
                                  <Trash2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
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

        <UserFormDialog
          ref={formDialogRef}
          isSubmitting={createUser.isPending || updateUser.isPending}
          onCreate={(dto, image) => createUser.mutate({ dto, image })}
          onUpdate={(id, dto, image) => updateUser.mutate({ id, dto, image })}
        />

        <ResetPasswordDialog
          ref={resetDialogRef}
          isSubmitting={resetPassword.isPending}
          requireOldPassword={user?.tier !== 'SUPER'}
          onSubmit={(username, dto) => resetPassword.mutate({ username, dto })}
        />

        <ConfirmDialog
          ref={deleteDialogRef}
          title="ยืนยันลบผู้ใช้"
          description="ผู้ใช้นี้จะถูกลบออกจากระบบและเข้าสู่ระบบไม่ได้อีก"
          confirmLabel="ลบ"
          isLoading={deleteUser.isPending}
          onConfirm={() => deleteUser.mutate(targetIdRef.current)}
        />
      </div>
    </Card>
  )
}
