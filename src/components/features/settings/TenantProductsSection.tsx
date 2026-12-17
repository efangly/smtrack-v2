'use client'

import { useRef, useState } from 'react'

import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { useSaveTenantProducts } from '@/hooks/useTenantMutations'
import { useTenants } from '@/hooks/useTenants'
import { PRODUCT_IDS, PRODUCT_LABELS, type ProductId } from '@/lib/products'

/** อยู่ในฟอร์มแก้ไของค์กร จึงไม่มี <form> ของตัวเอง (แบบเดียวกับ TenantLabelsSection) */
export function TenantProductsSection({ tenantId }: { tenantId: string }) {
  const { tenantById } = useTenants()
  const tenant = tenantById.get(tenantId)
  const save = useSaveTenantProducts(tenantId)
  const confirmRef = useRef<ConfirmDialogHandle>(null)
  // null = ยังไม่แก้ แสดงค่าจาก server
  const [edited, setEdited] = useState<ProductId[] | null>(null)

  // auth service รุ่นเก่าไม่มี field นี้ จึงยังแก้ไม่ได้
  if (!tenant?.products) return null

  const saved = PRODUCT_IDS.filter((id) => tenant.products?.includes(id))
  const selected = edited ?? saved
  const removed = saved.filter((id) => !selected.includes(id))
  const changed =
    removed.length > 0 || selected.some((id) => !saved.includes(id))

  const toggle = (product: ProductId) =>
    setEdited(
      PRODUCT_IDS.filter((id) =>
        id === product ? !selected.includes(id) : selected.includes(id),
      ),
    )
  const submit = () =>
    save.mutate(selected, { onSuccess: () => setEdited(null) })

  return (
    <div className="flex flex-col gap-3">
      <div className="divider my-0">ระบบที่ใช้</div>
      <div
        role="group"
        aria-label="ระบบที่ใช้"
        className="flex flex-wrap gap-x-6 gap-y-2"
      >
        {PRODUCT_IDS.map((product) => (
          <label
            key={product}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="checkbox"
              className="checkbox checkbox-sm checkbox-primary"
              checked={selected.includes(product)}
              disabled={save.isPending}
              onChange={() => toggle(product)}
            />
            {PRODUCT_LABELS[product]}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-base-content/60">
          มีผลกับผู้ใช้ภายในประมาณ 15 นาที
        </p>
        <button
          type="button"
          className="btn btn-sm btn-outline btn-primary"
          disabled={!changed || save.isPending}
          onClick={() =>
            removed.length > 0 ? confirmRef.current?.showModal() : submit()
          }
        >
          {save.isPending && (
            <span className="loading loading-spinner loading-xs" />
          )}
          บันทึกระบบที่ใช้
        </button>
      </div>

      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันปิดระบบ"
        description={`ผู้ใช้ของ ${tenant.name} จะเข้า ${removed
          .map((id) => PRODUCT_LABELS[id])
          .join(', ')} ไม่ได้ ข้อมูลเดิมยังอยู่และอุปกรณ์ยังส่งข้อมูลต่อ`}
        confirmLabel="ปิดระบบ"
        isLoading={save.isPending}
        onConfirm={submit}
      />
    </div>
  )
}
