'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import {
  useRegisterMcoldDevice,
  useUpdateMcoldDevice,
} from '@/hooks/useMcoldManage'
import { sortedDepartments, useTenants } from '@/hooks/useTenants'
import type { McoldDevice } from '@/lib/api/mcold/schemas'
import { tenantLabel } from '@/lib/api/tenants'
import { useAuthStore } from '@/store/useAuthStore'

export interface McoldDeviceFormDialogHandle {
  open: (device?: McoldDevice) => void
}

type FormValues = {
  sn: string
  name: string
  location: string
  department_id: string
}

export const McoldDeviceFormDialog = forwardRef<McoldDeviceFormDialogHandle>(
  function McoldDeviceFormDialog(_, ref) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [editing, setEditing] = useState<McoldDevice | null>(null)
    // foam ลงทะเบียนเข้า tenant ของ token เสมอ จึงให้เลือกได้เฉพาะ department ของ tenant นั้น
    const tenantId = useAuthStore((state) => state.payload?.tenantId)
    const { tenantById } = useTenants()
    const { data: me } = useCurrentUser()
    const tenant = tenantById.get(tenantId ?? '')
    const departmentWord = tenantLabel(tenant ?? me?.tenant, 'department')
    const register_ = useRegisterMcoldDevice()
    const update = useUpdateMcoldDevice()
    const {
      register,
      control,
      handleSubmit,
      reset,
      formState: { errors },
    } = useForm<FormValues>()

    useImperativeHandle(ref, () => ({
      open: (device) => {
        setEditing(device ?? null)
        reset({
          sn: device?.sn ?? '',
          name: device?.name ?? '',
          location: device?.location ?? '',
          department_id: device?.department_id ?? '',
        })
        dialogRef.current?.showModal()
      },
    }))

    const close = () => dialogRef.current?.close()
    const submit = handleSubmit(({ sn, ...fields }) => {
      if (!editing) {
        register_.mutate({ sn: sn.trim(), ...fields }, { onSuccess: close })
        return
      }
      const changes = Object.fromEntries(
        Object.entries(fields).filter(
          ([key, value]) => value !== editing[key as keyof typeof fields],
        ),
      )
      if (Object.keys(changes).length === 0) return close()
      update.mutate({ sn: editing.sn, changes }, { onSuccess: close })
    })

    return (
      <dialog ref={dialogRef} className="modal">
        <div className="modal-box">
          <h3 className="text-lg font-bold">
            {editing ? 'แก้ไขอุปกรณ์ mCOLD' : 'ลงทะเบียนอุปกรณ์ mCOLD'}
          </h3>
          <form
            onSubmit={submit}
            noValidate
            className="mt-4 flex flex-col gap-3"
          >
            <label className="form-control">
              <span className="label-text mb-1 block text-xs">Serial *</span>
              <input
                className="input input-sm input-bordered w-full font-mono read-only:opacity-60"
                readOnly={!!editing}
                {...register('sn', {
                  validate: (value) =>
                    !!editing ||
                    (!!value.trim() && !/[/+#]/.test(value)) ||
                    'กรุณากรอก serial (ห้ามมี / + #)',
                })}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.sn?.message}
              </span>
            </label>

            <label className="form-control">
              <span className="label-text mb-1 block text-xs">ชื่ออุปกรณ์</span>
              <input
                className="input input-sm input-bordered w-full"
                {...register('name')}
              />
            </label>

            <label className="form-control">
              <span className="label-text mb-1 block text-xs">สถานที่</span>
              <input
                className="input input-sm input-bordered w-full"
                {...register('location')}
              />
            </label>

            <div className="form-control">
              <span className="label-text mb-1 block text-xs">
                {departmentWord} *
              </span>
              <Controller
                control={control}
                name="department_id"
                rules={{ required: `กรุณาเลือก${departmentWord}` }}
                render={({ field }) => (
                  <SearchableSelect
                    ariaLabel={`เลือก${departmentWord}`}
                    placeholder={`เลือก${departmentWord}`}
                    options={sortedDepartments(tenant).map((item) => ({
                      value: item.id,
                      label: item.name,
                    }))}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                  />
                )}
              />
              <span className="mt-1 text-xs text-error empty:hidden">
                {errors.department_id?.message}
              </span>
            </div>

            <div className="modal-action">
              <button type="button" className="btn" onClick={close}>
                ยกเลิก
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={register_.isPending || update.isPending}
              >
                บันทึก
              </button>
            </div>
          </form>
        </div>
      </dialog>
    )
  },
)
