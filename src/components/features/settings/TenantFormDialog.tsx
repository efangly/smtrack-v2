'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { useTenants, useTenantWords } from '@/hooks/useTenants'
import {
  TENANT_KIND_LABELS,
  type Tenant,
  type TenantInput,
} from '@/lib/api/tenants'

import { TenantDepartmentsSection } from './TenantDepartmentsSection'
import { TenantLabelsSection } from './TenantLabelsSection'
import { TenantProductsSection } from './TenantProductsSection'

export interface TenantFormDialogHandle {
  open: (tenant?: Tenant) => void
}

type TenantFormValues = Omit<TenantInput, 'image'> & { image?: FileList }

// ฟิลด์ข้อความล้วนที่ไม่มี logic พิเศษ — ไล่ render จาก array แบบเดียวกับ DeviceConfigPanel
const TEXT_FIELDS: {
  key: Exclude<keyof TenantFormValues, 'image'>
  label: string
}[] = [
  { key: 'address', label: 'ที่อยู่' },
  { key: 'tel', label: 'เบอร์โทร' },
  { key: 'contactName', label: 'ชื่อผู้ติดต่อ' },
  { key: 'contactTel', label: 'เบอร์ผู้ติดต่อ' },
  { key: 'latitude', label: 'ละติจูด' },
  { key: 'longitude', label: 'ลองจิจูด' },
]

export const TenantFormDialog = forwardRef<
  TenantFormDialogHandle,
  {
    onSubmit: (id: string | null, dto: TenantInput) => void
    isSubmitting?: boolean
  }
>(function TenantFormDialog({ onSubmit, isSubmitting }, ref) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [editing, setEditing] = useState<Tenant | null>(null)
  const editingId = editing?.id ?? null

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TenantFormValues>({ defaultValues: {} })

  const [openCount, setOpenCount] = useState(0)
  const { tenantById } = useTenants()
  const kind = useWatch({ control, name: 'kind' })
  // เปลี่ยนประเภทในฟอร์มแล้วให้คำเรียกตามประเภทใหม่ทันที
  const saved = editingId ? (tenantById.get(editingId) ?? editing) : null
  const { tenantWord } = useTenantWords(
    saved && saved.kind === kind ? saved : { kind: kind ?? 'HOSPITAL' },
  )

  useImperativeHandle(ref, () => ({
    open: (tenant) => {
      setOpenCount((count) => count + 1)
      setEditing(tenant ?? null)
      // reset() ของ react-hook-form คงค่าเดิมไว้ถ้าเป็น undefined จึงต้องส่ง '' เพื่อล้าง
      reset({
        name: tenant?.name ?? '',
        kind: tenant?.kind ?? 'HOSPITAL',
        address: tenant?.address ?? '',
        tel: tenant?.tel ?? '',
        contactName: tenant?.contactName ?? '',
        contactTel: tenant?.contactTel ?? '',
        latitude: tenant?.latitude ?? '',
        longitude: tenant?.longitude ?? '',
      })
      dialogRef.current?.showModal()
    },
  }))

  const submit = handleSubmit((values) => {
    const { image, contactTel, kind, ...rest } = values
    const file = image?.[0]
    const dto: TenantInput = {
      ...rest,
      // backend ไม่รับ contactTel ว่าง (ขั้นต่ำ 9 ตัว)
      ...(contactTel ? { contactTel } : {}),
      // เปลี่ยน kind กระทบ role ของผู้ใช้ใน tenant จึงส่งเฉพาะเมื่อเปลี่ยนจริง
      ...(kind !== editing?.kind ? { kind } : {}),
      ...(file ? { image: file } : {}),
    }
    onSubmit(editingId, dto)
    dialogRef.current?.close()
  })

  return (
    <dialog ref={dialogRef} className="modal">
      <div className="modal-box max-w-2xl">
        <h3 className="text-lg font-bold">
          {editingId ? 'แก้ไข' : 'เพิ่ม'}
          {tenantWord}
        </h3>
        <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                ชื่อ{tenantWord} *
              </label>
              <input
                className="input input-sm input-bordered w-full"
                aria-label={`ชื่อ${tenantWord}`}
                {...register('name', {
                  required: `กรุณากรอกชื่อ${tenantWord}`,
                  maxLength: {
                    value: 150,
                    message: `ชื่อ${tenantWord}ยาวไม่เกิน 150 ตัวอักษร`,
                  },
                })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.name?.message}
              </span>
            </div>

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">ประเภท</label>
              <select
                className="select select-sm select-bordered w-full"
                aria-label="ประเภท"
                {...register('kind')}
              >
                {Object.entries(TENANT_KIND_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {TEXT_FIELDS.map((field) => (
              <div key={field.key} className="form-control">
                <label className="label-text mb-1 block text-xs">
                  {field.label}
                </label>
                <input
                  className="input input-sm input-bordered w-full"
                  aria-label={field.label}
                  {...register(
                    field.key,
                    field.key === 'contactTel'
                      ? {
                          validate: (value) =>
                            !value ||
                            (value.length >= 9 && value.length <= 20) ||
                            'ต้องยาว 9–20 ตัวอักษร',
                        }
                      : undefined,
                  )}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors[field.key]?.message}
                </span>
              </div>
            ))}

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                รูป{tenantWord}
              </label>
              <input
                type="file"
                accept="image/*"
                className="file-input file-input-sm file-input-bordered w-full"
                {...register('image')}
              />
            </div>
          </div>

          {!editingId && (
            <p className="text-xs text-base-content/60">
              หลังบันทึก ให้เปิดแก้ไขอีกครั้งเพื่อเลือกระบบที่ใช้
              ก่อนหน้านั้นผู้ใช้จะยังเข้าระบบใดไม่ได้
            </p>
          )}

          {editingId && (
            <>
              <TenantProductsSection
                key={`products-${editingId}-${openCount}`}
                tenantId={editingId}
              />
              <TenantLabelsSection
                key={`${editingId}-${openCount}`}
                tenantId={editingId}
              />
              <TenantDepartmentsSection tenantId={editingId} />
            </>
          )}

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
