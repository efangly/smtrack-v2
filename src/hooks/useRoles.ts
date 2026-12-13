'use client'

import { useQuery } from '@tanstack/react-query'

import { getRoles } from '@/lib/api/roles'

/** role catalogue ของ tenant kind หนึ่ง — ดูได้เฉพาะ tier ADMIN ขึ้นไป */
export function useRoles(kind: string) {
  return useQuery({
    queryKey: ['roles', kind],
    queryFn: () => getRoles(kind),
    enabled: !!kind,
    staleTime: 5 * 60_000,
  })
}
