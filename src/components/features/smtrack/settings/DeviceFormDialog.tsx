'use client'

import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { ImageUploadField } from '@/components/ui/ImageUploadField'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import type {
  CreateDeviceInput,
  Device,
  UpdateDeviceInput,
} from '@/lib/api/devices'
import {
  sortedDepartments,
  useTenants,
  useTenantWords,
} from '@/hooks/useTenants'
import { resolveDeviceImageUrl } from '@/lib/imageUrl'
import { tenantsWithProduct } from '@/lib/products'

export interface DeviceFormDialogHandle {
  open: (device?: Device) => void
}

type DeviceFormValues = Omit<CreateDeviceInput, 'positionPic'> & {
  positionPic?: File | null
}

const TEXT_FIELDS: { key: keyof DeviceFormValues; label: string }[] = [
  { key: 'name', label: 'ชื่ออุปกรณ์' },
  { key: 'location', label: 'สถานที่' },
  { key: 'position', label: 'ตำแหน่งติดตั้ง' },
  { key: 'tag', label: 'แท็ก' },
  { key: 'remark', label: 'หมายเหตุ' },
]

export const DeviceFormDialog = forwardRef<
  DeviceFormDialogHandle,
  {
    onCreate: (dto: CreateDeviceInput) => void
    onUpdate: (serial: string, dto: UpdateDeviceInput) => void
    isSubmitting?: boolean
  }
>(function DeviceFormDialog({ onCreate, onUpdate, isSubmitting }, ref) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // เก็บทั้ง device ไม่ใช่แค่ id เพราะต้องใช้ positionPic เดิมมาแสดงเป็น preview
  const [editing, setEditing] = useState<Device | null>(null)
  const { tenants, tenantById } = useTenants()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DeviceFormValues>({ defaultValues: {} })

  const tenantId = useWatch({ control, name: 'tenantId' }) ?? ''
  const selectedTenant = tenantById.get(tenantId)
  const { tenantWord, departmentWord } = useTenantWords(selectedTenant)

  const tenantSelectOptions = useMemo(
    () =>
      tenantsWithProduct(tenants, 'smtrack', editing?.tenantId).map(
        (tenant) => ({ value: tenant.id, label: tenant.name }),
      ),
    [tenants, editing?.tenantId],
  )
  // backend ไม่ตรวจว่า department อยู่ใน tenant ที่เลือก ฟอร์มจึงต้องกรองเอง
  const departmentSelectOptions = useMemo(
    () =>
      sortedDepartments(selectedTenant).map((department) => ({
        value: department.id,
        label: department.name,
      })),
    [selectedTenant],
  )

  function handleTenantChange(nextTenantId: string) {
    setValue('tenantId', nextTenantId, { shouldValidate: true })
    const first = sortedDepartments(tenantById.get(nextTenantId))[0]
    setValue('departmentId', first?.id ?? '')
  }

  useImperativeHandle(ref, () => ({
    open: (device) => {
      setEditing(device ?? null)
      // ผู้ใช้ที่เห็น tenant เดียวไม่ต้องเลือกเอง
      const choices = tenantsWithProduct(tenants, 'smtrack')
      const onlyTenant = choices.length === 1 ? choices[0] : undefined

      reset(
        device
          ? {
              serial: device.serial ?? undefined,
              staticName: device.staticName,
              tenantId: device.tenantId ?? '',
              departmentId: device.departmentId,
              name: device.name ?? undefined,
              seq: device.seq,
              status: device.status,
              // firmware อยู่บนกล่องฮาร์ดแวร์ ไม่ใช่จุดติดตั้ง — อาจว่างถ้ายังไม่เคยเสียบกล่อง
              firmware: device.hardware?.firmware ?? undefined,
              location: device.location ?? undefined,
              position: device.position ?? undefined,
              tag: device.tag ?? undefined,
              remark: device.remark ?? undefined,
              installDate: device.hardware?.installDate?.slice(0, 10),
              positionPic: null,
            }
          : {
              // react-hook-form's reset() falls back to the *current* field
              // value when a key is `undefined` — must pass '' to actually
              // clear an uncontrolled input, not undefined.
              serial: '',
              staticName: '',
              tenantId: onlyTenant?.id ?? '',
              departmentId: sortedDepartments(onlyTenant)[0]?.id ?? '',
              name: '',
              seq: 0,
              status: true,
              firmware: '',
              location: '',
              position: '',
              tag: '',
              remark: '',
              installDate: '',
              positionPic: null,
            },
      )
      dialogRef.current?.showModal()
    },
  }))

  const submit = handleSubmit((values) => {
    const { positionPic, ...rest } = values
    const dto = { ...rest, ...(positionPic ? { positionPic } : {}) }
    if (!editing) {
      onCreate(dto)
    } else if (editing.serial) {
      // serial และ staticName เปลี่ยนผ่านฟอร์มนี้ไม่ได้
      const changes: Partial<typeof dto> = { ...dto }
      delete changes.serial
      delete changes.staticName
      onUpdate(editing.serial, changes)
    }
    dialogRef.current?.close()
  })

  return (
    <dialog ref={dialogRef} className="modal">
      <div className="modal-box max-w-2xl">
        <h3 className="text-lg font-bold">
          {editing ? 'แก้ไขอุปกรณ์' : 'เพิ่มอุปกรณ์'}
        </h3>
        <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="form-control">
              <label className="label-text mb-1 block text-xs">Serial *</label>
              <input
                className="input input-sm input-bordered w-full font-mono read-only:opacity-60"
                aria-label="Serial"
                readOnly={!!editing}
                {...register('serial', { required: 'กรุณากรอก serial' })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.serial?.message}
              </span>
              {editing && (
                <span className="mt-1 text-xs text-base-content/60">
                  เปลี่ยนกล่องได้จากปุ่มสลับกล่องในหน้าอุปกรณ์
                </span>
              )}
            </div>

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                ชื่อจุดติดตั้ง (ถาวร) *
              </label>
              <input
                className="input input-sm input-bordered w-full read-only:opacity-60"
                aria-label="ชื่อจุดติดตั้ง"
                readOnly={!!editing}
                {...register('staticName', {
                  required: 'กรุณากรอกชื่อจุดติดตั้ง',
                })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.staticName?.message}
              </span>
            </div>

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                {tenantWord} *
              </label>
              <Controller
                control={control}
                name="tenantId"
                rules={{ required: `กรุณาเลือก${tenantWord}` }}
                render={({ field }) => (
                  <SearchableSelect
                    ariaLabel={`เลือก${tenantWord}`}
                    placeholder={`เลือก${tenantWord}`}
                    options={tenantSelectOptions}
                    value={field.value ?? ''}
                    onChange={handleTenantChange}
                  />
                )}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.tenantId?.message}
              </span>
            </div>

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                {departmentWord} *
              </label>
              <Controller
                control={control}
                name="departmentId"
                rules={{ required: `กรุณาเลือก${departmentWord}` }}
                render={({ field }) => (
                  <SearchableSelect
                    ariaLabel={`เลือก${departmentWord}`}
                    placeholder={`เลือก${departmentWord}`}
                    options={departmentSelectOptions}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                  />
                )}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.departmentId?.message}
              </span>
            </div>

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                Firmware *
              </label>
              <input
                className="input input-sm input-bordered w-full"
                {...register('firmware', { required: 'กรุณากรอก firmware' })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.firmware?.message}
              </span>
            </div>

            {TEXT_FIELDS.map((field) => (
              <div key={field.key} className="form-control">
                <label className="label-text mb-1 block text-xs">
                  {field.label}
                </label>
                <input
                  className="input input-sm input-bordered w-full"
                  {...register(field.key)}
                />
              </div>
            ))}

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">ลำดับ</label>
              <input
                type="number"
                className="input input-sm input-bordered w-full"
                {...register('seq', { valueAsNumber: true })}
              />
            </div>

            {/* ช่องรูปอยู่คอลัมน์ซ้าย ให้เห็นก่อนวันที่ติดตั้ง */}
            <Controller
              control={control}
              name="positionPic"
              render={({ field }) => (
                <ImageUploadField
                  label="รูปตำแหน่งติดตั้ง"
                  currentUrl={resolveDeviceImageUrl(editing?.positionPic)}
                  value={field.value ?? null}
                  onChange={field.onChange}
                  shape="square"
                  size={72}
                  fit="contain"
                />
              )}
            />

            <div className="form-control">
              <label className="label-text mb-1 block text-xs">
                วันที่ติดตั้ง
              </label>
              <input
                type="date"
                className="input input-sm input-bordered w-full"
                {...register('installDate')}
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                {...register('status')}
              />
              เปิดใช้งานอุปกรณ์
            </label>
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
