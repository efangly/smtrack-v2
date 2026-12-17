'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { ImageUploadField } from '@/components/ui/ImageUploadField'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { useRoles } from '@/hooks/useRoles'
import {
  sortedDepartments,
  useTenants,
  useTenantWords,
} from '@/hooks/useTenants'
import type { CreateUserInput, UpdateUserInput, User } from '@/lib/api/users'
import { resolveApiImageUrl } from '@/lib/imageUrl'
import { assignableRoles } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'
import { roleLabel } from '@/types/auth'

import { TenantProductBadges } from './TenantProductBadges'

export interface UserFormDialogHandle {
  open: (user?: User) => void
}

interface UserFormValues {
  tenantId: string
  departmentIds: string[]
  username: string
  password: string
  role: string
  status: boolean
  display: string
  comment: string
  image: File | null
}

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

// ส่งเฉพาะ field ที่เปลี่ยน — ส่ง role/tenant ซ้ำของเดิมทำให้ server ตรวจเพดานสิทธิ์
// โดยไม่จำเป็น
function changedFields(values: UserFormValues, user: User): UpdateUserInput {
  const dto: UpdateUserInput = {}
  const username = values.username.trim().toLowerCase()
  if (values.username !== user.username) dto.username = username
  if (values.role !== user.role) dto.role = values.role
  if (values.status !== user.status) dto.status = values.status
  if (values.display !== (user.display ?? '')) dto.display = values.display
  if (values.comment !== (user.comment ?? '')) dto.comment = values.comment
  if (!sameIds(values.departmentIds, user.departmentIds)) {
    dto.departmentIds = values.departmentIds
  }
  // ย้าย tenant ต้องบอก department ใหม่ และ role ของ kind ใหม่มาด้วยเสมอ
  if (values.tenantId !== user.tenantId) {
    dto.tenantId = values.tenantId
    dto.departmentIds = values.departmentIds
    dto.role = values.role
  }
  return dto
}

export const UserFormDialog = forwardRef<
  UserFormDialogHandle,
  {
    onCreate: (dto: CreateUserInput, image?: File) => void
    onUpdate: (id: string, dto: UpdateUserInput, image?: File) => void
    isSubmitting?: boolean
  }
>(function UserFormDialog({ onCreate, onUpdate, isSubmitting }, ref) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // เก็บทั้ง user ไม่ใช่แค่ id เพราะต้องใช้ค่าเดิมทั้งเป็น preview และหาส่วนที่เปลี่ยน
  const [editing, setEditing] = useState<User | null>(null)
  const me = useAuthStore((state) => state.payload)
  // บัญชีตัวเอง: เปลี่ยน role ไม่ได้ และไม่ควรย้าย tenant หรือปิดใช้งานตัวเอง
  const isSelf = !!editing && editing.id === me?.id
  // tier ADMIN อยู่ได้แค่ใน tenant ตัวเอง
  const canPickTenant = me?.tier === 'SUPER' || me?.tier === 'SERVICE'

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<UserFormValues>({ defaultValues: { departmentIds: [] } })

  const tenantId = useWatch({ control, name: 'tenantId' })
  const role = useWatch({ control, name: 'role' })
  const { tenants, tenantById } = useTenants()
  const tenant = tenantById.get(tenantId)
  const departments = sortedDepartments(tenant)
  const { tenantWord, departmentWord } = useTenantWords(tenant)
  const { data: catalogue } = useRoles(tenant?.kind ?? '')

  const roles = assignableRoles(me, catalogue ?? [])
  // role ปัจจุบันต้องอยู่ในตัวเลือกเสมอ แม้ catalogue ยังโหลดไม่เสร็จ
  const roleOptions = role && !roles.includes(role) ? [role, ...roles] : roles

  useImperativeHandle(ref, () => ({
    open: (user) => {
      setEditing(user ?? null)
      reset({
        tenantId: user?.tenantId ?? (canPickTenant ? '' : me?.tenantId),
        departmentIds: user?.departmentIds ?? [],
        username: user?.username ?? '',
        password: '',
        role: user?.role ?? 'USER',
        status: user?.status ?? true,
        display: user?.display ?? '',
        comment: user?.comment ?? '',
        image: null,
      })
      dialogRef.current?.showModal()
    },
  }))

  const submit = handleSubmit((values) => {
    const image = values.image ?? undefined
    if (editing) {
      onUpdate(editing.id, changedFields(values, editing), image)
    } else {
      const { username, password, display, comment } = values
      onCreate(
        {
          tenantId: values.tenantId,
          departmentIds: values.departmentIds,
          username: username.trim(),
          password,
          role: values.role,
          status: values.status,
          // server ไม่รับ display ว่าง
          ...(display ? { display } : {}),
          ...(comment ? { comment } : {}),
        },
        image,
      )
    }
    dialogRef.current?.close()
  })

  return (
    <dialog ref={dialogRef} className="modal">
      <div className="modal-box max-w-2xl">
        <h3 className="text-lg font-bold">
          {editing ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้'}
        </h3>
        <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="form-control">
              <label
                htmlFor="user-username"
                className="label-text mb-1 block text-xs"
              >
                ชื่อผู้ใช้ *
              </label>
              <input
                id="user-username"
                className="input input-sm input-bordered w-full"
                autoComplete="off"
                {...register('username', {
                  required: 'กรุณากรอกชื่อผู้ใช้',
                  maxLength: {
                    value: 40,
                    message: 'ชื่อผู้ใช้ยาวไม่เกิน 40 ตัวอักษร',
                  },
                })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.username?.message}
              </span>
            </div>

            {!editing && (
              <div className="form-control">
                <label
                  htmlFor="user-password"
                  className="label-text mb-1 block text-xs"
                >
                  รหัสผ่าน *
                </label>
                <input
                  id="user-password"
                  type="password"
                  className="input input-sm input-bordered w-full"
                  autoComplete="new-password"
                  {...register('password', {
                    required: 'กรุณากรอกรหัสผ่าน',
                    minLength: {
                      value: 4,
                      message: 'รหัสผ่านอย่างน้อย 4 ตัวอักษร',
                    },
                    maxLength: {
                      value: 20,
                      message: 'รหัสผ่านยาวไม่เกิน 20 ตัวอักษร',
                    },
                  })}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors.password?.message}
                </span>
              </div>
            )}

            <div className="form-control">
              <label
                htmlFor="user-display"
                className="label-text mb-1 block text-xs"
              >
                ชื่อที่แสดง
              </label>
              <input
                id="user-display"
                className="input input-sm input-bordered w-full"
                {...register('display', {
                  maxLength: {
                    value: 50,
                    message: 'ชื่อที่แสดงยาวไม่เกิน 50 ตัวอักษร',
                  },
                })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.display?.message}
              </span>
            </div>

            {canPickTenant && !isSelf && (
              <div className="form-control">
                <label
                  htmlFor="user-tenant"
                  className="label-text mb-1 block text-xs"
                >
                  {tenantWord} *
                </label>
                <Controller
                  control={control}
                  name="tenantId"
                  rules={{ required: `กรุณาเลือก${tenantWord}` }}
                  render={({ field }) => (
                    <SearchableSelect
                      id="user-tenant"
                      options={tenants.map((item) => ({
                        value: item.id,
                        label: item.name,
                      }))}
                      value={field.value ?? ''}
                      onChange={(value) => {
                        if (value === field.value) return
                        field.onChange(value)
                        // department และ role ที่กำหนดเองผูกกับ tenant เดิม
                        setValue('departmentIds', [])
                        setValue('role', 'USER')
                      }}
                      onBlur={field.onBlur}
                      placeholder={`- เลือก${tenantWord} -`}
                    />
                  )}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors.tenantId?.message}
                </span>
                {tenant?.products && (
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-base-content/60">
                    ระบบที่ใช้ได้:
                    <TenantProductBadges products={tenant.products} />
                  </div>
                )}
              </div>
            )}

            {!isSelf && (
              <div className="form-control">
                <label
                  htmlFor="user-role"
                  className="label-text mb-1 block text-xs"
                >
                  สิทธิ์
                </label>
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <select
                      id="user-role"
                      className="select select-sm select-bordered w-full"
                      {...field}
                    >
                      {roleOptions.map((option) => (
                        <option key={option} value={option}>
                          {roleLabel(option)}
                        </option>
                      ))}
                    </select>
                  )}
                />
              </div>
            )}

            <div className="form-control">
              <label
                htmlFor="user-comment"
                className="label-text mb-1 block text-xs"
              >
                หมายเหตุ
              </label>
              <input
                id="user-comment"
                className="input input-sm input-bordered w-full"
                {...register('comment', {
                  maxLength: {
                    value: 255,
                    message: 'หมายเหตุยาวไม่เกิน 255 ตัวอักษร',
                  },
                })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.comment?.message}
              </span>
            </div>

            <fieldset className="sm:col-span-2">
              <legend className="label-text mb-1 text-xs">
                {departmentWord}
              </legend>
              {departments.length === 0 ? (
                <p className="text-sm text-base-content/60">
                  {tenant
                    ? `${tenantWord}นี้ยังไม่มี${departmentWord}`
                    : `เลือก${tenantWord}ก่อน`}
                </p>
              ) : (
                <div className="scrollbar-slim grid max-h-40 gap-1 overflow-y-auto rounded-box border border-base-300 p-2 sm:grid-cols-2">
                  {departments.map((department) => (
                    <label
                      key={department.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        value={department.id}
                        {...register('departmentIds')}
                      />
                      {department.name}
                    </label>
                  ))}
                </div>
              )}
              <p className="mt-1 text-xs text-base-content/60">
                ผู้ใช้ทั่วไปที่ไม่ได้เลือก{departmentWord}จะไม่เห็นข้อมูลอุปกรณ์
              </p>
            </fieldset>

            <Controller
              control={control}
              name="image"
              render={({ field }) => (
                <ImageUploadField
                  label="รูปโปรไฟล์"
                  currentUrl={resolveApiImageUrl(editing?.pic)}
                  value={field.value ?? null}
                  onChange={field.onChange}
                  size={72}
                />
              )}
            />

            {!isSelf && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  {...register('status')}
                />
                เปิดใช้งานบัญชี
              </label>
            )}
          </div>

          <div className="modal-action">
            <button
              type="button"
              className="btn"
              onClick={() => dialogRef.current?.close()}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <span className="loading loading-spinner loading-xs" />
              )}
              บันทึก
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  )
})
