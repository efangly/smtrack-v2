'use client'

import { useMemo } from 'react'

import { useHydrated } from '@/hooks/useHydrated'
import { availableProducts, type ProductId } from '@/lib/products'
import { useAuthStore } from '@/store/useAuthStore'

/** ระบบที่ผู้ใช้ปัจจุบันเข้าได้ — ว่างก่อน hydrate เพราะ token อยู่ใน localStorage */
export function useProducts(): ProductId[] {
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)
  return useMemo(
    () => (hydrated ? availableProducts(user) : []),
    [hydrated, user],
  )
}
