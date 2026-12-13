'use client'

import { useHydrated } from '@/hooks/useHydrated'
import { canManageMcold } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

export function useCanManageMcold(): boolean {
  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  return hydrated && canManageMcold(payload)
}
