'use client'

import { useQuery } from '@tanstack/react-query'

import { useHydrated } from '@/hooks/useHydrated'
import { getMe } from '@/lib/api/me'
import { useAuthStore } from '@/store/useAuthStore'

/**
 * ข้อมูลผู้ใช้ที่ล็อกอินอยู่ — JWT มีแค่ id ของ tenant/department จึงต้องดึงชื่อและ
 * รูปจาก GET /auth/user/:id
 *
 * id อ่านจาก token ใน localStorage จึงต้องรอ hydrate ก่อน ไม่งั้น markup ฝั่ง server
 * กับ client จะไม่ตรงกัน
 */
export function useCurrentUser() {
  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  const id = hydrated ? (payload?.id ?? '') : ''
  const query = useQuery({
    queryKey: ['me', id],
    queryFn: () => getMe(id),
    enabled: !!id,
  })

  return { ...query, payload, hydrated }
}
