'use client'

import { useHydrated } from '@/hooks/useHydrated'
import { canManageTlog, canPublishTlogFirmware } from '@/lib/permissions'
import { useAuthStore } from '@/store/useAuthStore'

export function useCanManageTlog(): boolean {
  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  return hydrated && canManageTlog(payload)
}

export function useCanPublishTlogFirmware(): boolean {
  const hydrated = useHydrated()
  const payload = useAuthStore((state) => state.payload)
  return hydrated && canPublishTlogFirmware(payload)
}
