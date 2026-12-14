'use client'

import { useQuery } from '@tanstack/react-query'

import { useMcoldDevices } from '@/hooks/useMcoldQueries'
import { getDevices } from '@/lib/api/devices'
import { getAllLegacyDevices } from '@/lib/api/legacy/devices'
import { isProductEnabled, type ProductId } from '@/lib/products'
import {
  fromLegacy,
  fromMcold,
  fromSmtrack,
  type OverviewDevice,
} from '@/lib/products/overview'

// ดึง legacy ครบทุกหน้าแพงกว่าระบบอื่น จึงรีเฟรชห่างกว่าหน้ารายการ
const LEGACY_REFRESH_MS = 5 * 60_000

export interface ProductDevices {
  product: ProductId
  devices: OverviewDevice[]
  isLoading: boolean
  isError: boolean
  /** มีเครื่องมากกว่าที่ดึงมานับ */
  truncated: boolean
}

/** query แยกต่อระบบ — ระบบหนึ่งล่มไม่กระทบระบบอื่น */
export function useOverviewDevices(): ProductDevices[] {
  // key เดียวกับ useDevices() จึงได้ patch สถานะจาก SSE ด้วย
  const smtrack = useQuery({
    queryKey: ['devices', {}],
    queryFn: () => getDevices(),
    enabled: isProductEnabled('smtrack'),
    refetchInterval: 120_000,
  })
  const legacy = useQuery({
    queryKey: ['legacy', 'devices', 'all'],
    queryFn: getAllLegacyDevices,
    enabled: isProductEnabled('legacy'),
    refetchInterval: LEGACY_REFRESH_MS,
  })
  const mcold = useMcoldDevices({ enabled: isProductEnabled('mcold') })

  const all: ProductDevices[] = [
    {
      product: 'smtrack',
      devices: smtrack.data?.map(fromSmtrack) ?? [],
      isLoading: smtrack.isLoading,
      isError: smtrack.isError,
      truncated: false,
    },
    {
      product: 'legacy',
      devices: legacy.data?.devices.map(fromLegacy) ?? [],
      isLoading: legacy.isLoading,
      isError: legacy.isError,
      truncated: legacy.data?.truncated ?? false,
    },
    {
      product: 'mcold',
      devices: mcold.data?.map((device) => fromMcold(device)) ?? [],
      isLoading: mcold.isLoading,
      isError: mcold.isError,
      truncated: false,
    },
  ]
  return all.filter((item) => isProductEnabled(item.product))
}
