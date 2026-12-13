'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useForm } from 'react-hook-form'

import { useHydrated } from '@/hooks/useHydrated'
import type { Department } from '@/lib/api/tenants'

export interface DepartmentFormDialogHandle {
  open: (department?: Department) => void
}

export const DepartmentFormDialog = forwardRef<
  DepartmentFormDialogHandle,
  {
    /** คำเรียก department ของ tenant นี้ เช่น "วอร์ด" */
    word: string
    onSubmit: (id: string | null, name: string) => void
    isSubmitting?: boolean
  }
>(function DepartmentFormDialog({ word, onSubmit, isSubmitting }, ref) {
  const hydrated = useHydrated()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ name: string }>()

  useImperativeHandle(ref, () => ({
    open: (department) => {
      setEditingId(department?.id ?? null)
      reset({ name: department?.name ?? '' })
      dialogRef.current?.showModal()
    },
  }))

  const submit = handleSubmit(({ name }) => {
    onSubmit(editingId, name.trim())
    dialogRef.current?.close()
  })

  if (!hydrated) return null

  // portal ออกไป เพราะถูกเปิดจากใน <form> ของ TenantFormDialog — <form> ซ้อนกันไม่ได้
  return createPortal(
    <dialog
      ref={dialogRef}
      className="modal"
      // React ส่ง event จาก portal ขึ้นตามต้นไม้ component ไม่ใช่ DOM — ไม่กันไว้
      // การ submit ที่นี่ (รวม backdrop) จะไป submit ฟอร์ม tenant ที่ครอบอยู่ด้วย
      onSubmit={(event) => event.stopPropagation()}
    >
      <div className="modal-box max-w-md">
        <h3 className="text-lg font-bold">
          {editingId ? `แก้ไข${word}` : `เพิ่ม${word}`}
        </h3>
        <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3">
          <div className="form-control">
            <label className="label-text mb-1 block text-xs">
              ชื่อ{word} *
            </label>
            <input
              className="input input-sm input-bordered w-full"
              aria-label={`ชื่อ${word}`}
              {...register('name', {
                validate: (value) => !!value.trim() || `กรุณากรอกชื่อ${word}`,
                maxLength: { value: 150, message: 'ยาวไม่เกิน 150 ตัวอักษร' },
              })}
            />
            <span className="mt-1 text-xs text-error empty:hidden">
              {errors.name?.message}
            </span>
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
              บันทึก
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>,
    document.body,
  )
})
