'use client'

import type { ReactNode } from 'react'

import { useHydrated } from '@/hooks/useHydrated'
import { useProducts } from '@/hooks/useProducts'
import { PRODUCT_LABELS, type ProductId } from '@/lib/products'

/** กันหน้าของระบบที่ tenant ไม่ได้เปิดใช้ (backend ตอบ 403 เป็นด่านจริงอยู่แล้ว) */
export function ProductGuard({
  product,
  children,
}: {
  product: ProductId
  children: ReactNode
}) {
  const hydrated = useHydrated()
  const products = useProducts()

  if (!hydrated) {
    return (
      <div className="flex justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    )
  }
  if (!products.includes(product)) {
    return (
      <div className="alert alert-warning">
        <span>องค์กรของคุณไม่ได้เปิดใช้ระบบ {PRODUCT_LABELS[product]}</span>
      </div>
    )
  }
  return <>{children}</>
}
