'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { SearchableSelect } from '@/components/ui/SearchableSelect'
import {
  useCreateLegacyDevice,
  useUpdateLegacyDevice,
} from '@/hooks/useLegacyMutations'
import {
  sortedDepartments,
  useTenants,
  useTenantWords,
} from '@/hooks/useTenants'
import type { LegacyDevice } from '@/lib/api/legacy/devices'
import { tenantsWithProduct } from '@/lib/products'

import {
  toChanges,
  toCreateInput,
  toFormValues,
  type LegacyDeviceFormValues,
} from './deviceForm'

export interface LegacyDeviceFormDialogHandle {
  open: (device?: LegacyDevice) => void
}

const NUMBER_FIELDS = [
  { key: 'minTemp', label: 'อุณหภูมิต่ำสุด (°C)' },
  { key: 'maxTemp', label: 'อุณหภูมิสูงสุด (°C)' },
  { key: 'adjTemp', label: 'ค่าชดเชยอุณหภูมิ (°C)' },
  { key: 'record', label: 'Record' },
] as const

export const LegacyDeviceFormDialog = forwardRef<LegacyDeviceFormDialogHandle>(
  function LegacyDeviceFormDialog(_, ref) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [editing, setEditing] = useState<LegacyDevice | null>(null)
    const { tenants, tenantById } = useTenants()
    const create = useCreateLegacyDevice()
    const update = useUpdateLegacyDevice()
    const isSubmitting = create.isPending || update.isPending

    const {
      register,
      control,
      handleSubmit,
      reset,
      setValue,
      getValues,
      formState: { errors },
    } = useForm<LegacyDeviceFormValues>({ defaultValues: toFormValues() })

    const hospital = useWatch({ control, name: 'hospital' })
    const tenant = tenantById.get(hospital)
    const { tenantWord, departmentWord } = useTenantWords(tenant)

    useImperativeHandle(ref, () => ({
      open: (device) => {
        setEditing(device ?? null)
        reset(toFormValues(device))
        dialogRef.current?.showModal()
      },
    }))

    // ปิดหลังบันทึกสำเร็จเท่านั้น ถ้าพลาดข้อมูลที่กรอกไว้ยังอยู่
    const close = () => dialogRef.current?.close()
    const submit = handleSubmit((values) => {
      if (!editing) {
        create.mutate(toCreateInput(values, tenant), { onSuccess: close })
        return
      }
      const changes = toChanges(values, editing, tenant)
      if (Object.keys(changes).length === 0) return close()
      update.mutate({ sn: editing.sn, changes }, { onSuccess: close })
    })

    return (
      <dialog ref={dialogRef} className="modal">
        <div className="modal-box max-w-2xl">
          <h3 className="text-lg font-bold">
            {editing ? 'แก้ไขอุปกรณ์รุ่นเดิม' : 'เพิ่มอุปกรณ์รุ่นเดิม'}
          </h3>
          <form
            onSubmit={submit}
            noValidate
            className="mt-4 flex flex-col gap-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="form-control">
                <span className="label-text mb-1 block text-xs">Serial *</span>
                <input
                  className="input input-sm input-bordered w-full font-mono read-only:opacity-60"
                  readOnly={!!editing}
                  maxLength={100}
                  {...register('sn', {
                    validate: (value) => !!value.trim() || 'กรุณากรอก serial',
                  })}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors.sn?.message}
                </span>
              </label>

              <label className="form-control">
                <span className="label-text mb-1 block text-xs">
                  ชื่ออุปกรณ์ *
                </span>
                <input
                  className="input input-sm input-bordered w-full"
                  maxLength={100}
                  {...register('name', {
                    validate: (value) =>
                      !!value.trim() || 'กรุณากรอกชื่ออุปกรณ์',
                  })}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors.name?.message}
                </span>
              </label>

              <div className="form-control">
                <span className="label-text mb-1 block text-xs">
                  {tenantWord} *
                </span>
                <Controller
                  control={control}
                  name="hospital"
                  rules={{ required: `กรุณาเลือก${tenantWord}` }}
                  render={({ field }) => (
                    <SearchableSelect
                      ariaLabel={`เลือก${tenantWord}`}
                      placeholder={`เลือก${tenantWord}`}
                      options={tenantsWithProduct(
                        tenants,
                        'legacy',
                        editing?.hospital,
                      ).map((item) => ({
                        value: item.id,
                        label: item.name,
                      }))}
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value)
                        setValue('ward', '')
                      }}
                    />
                  )}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors.hospital?.message}
                </span>
              </div>

              <div className="form-control">
                <span className="label-text mb-1 block text-xs">
                  {departmentWord} *
                </span>
                <Controller
                  control={control}
                  name="ward"
                  rules={{ required: `กรุณาเลือก${departmentWord}` }}
                  render={({ field }) => (
                    <SearchableSelect
                      ariaLabel={`เลือก${departmentWord}`}
                      placeholder={`เลือก${departmentWord}`}
                      options={sortedDepartments(tenant).map((item) => ({
                        value: item.id,
                        label: item.name,
                      }))}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
                <span className="mt-1 text-xs text-error empty:hidden">
                  {errors.ward?.message}
                </span>
              </div>

              {NUMBER_FIELDS.map(({ key, label }) => (
                <label key={key} className="form-control">
                  <span className="label-text mb-1 block text-xs">{label}</span>
                  <input
                    type="number"
                    step="any"
                    className="input input-sm input-bordered w-full"
                    {...register(key, {
                      valueAsNumber: true,
                      validate: (value) => {
                        if (!Number.isFinite(value)) return 'กรุณากรอกตัวเลข'
                        if (key === 'record' && !Number.isInteger(value)) {
                          return 'ต้องเป็นจำนวนเต็ม'
                        }
                        if (key === 'maxTemp' && value < getValues('minTemp')) {
                          return 'ต้องไม่น้อยกว่าอุณหภูมิต่ำสุด'
                        }
                        return true
                      },
                    })}
                  />
                  <span className="mt-1 text-xs text-error empty:hidden">
                    {errors[key]?.message}
                  </span>
                </label>
              ))}
            </div>

            <div className="modal-action">
              <button type="button" className="btn" onClick={close}>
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
      </dialog>
    )
  },
)
