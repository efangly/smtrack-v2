'use client'

import { useHydrated } from '@/hooks/useHydrated'
import { canManageTlog } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

export function useCanManageTlog(): boolean {
  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  return hydrated && canManageTlog(payload)
}
