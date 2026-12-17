'use client'

import { useQuery } from '@tanstack/react-query'

import { useProducts } from '@/hooks/useProducts'
import { useTlogDevices } from '@/hooks/useTlogQueries'
import { getDevices } from '@/lib/api/devices'
import { getAllLegacyDevices } from '@/lib/api/legacy/devices'
import type { ProductId } from '@/lib/products'
import {
  fromLegacy,
  fromTlog,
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
  const products = useProducts()
  // key เดียวกับ useDevices() จึงได้ patch สถานะจาก SSE ด้วย
  const smtrack = useQuery({
    queryKey: ['devices', {}],
    queryFn: () => getDevices(),
    enabled: products.includes('smtrack'),
    refetchInterval: 120_000,
  })
  const legacy = useQuery({
    queryKey: ['legacy', 'devices', 'all'],
    queryFn: getAllLegacyDevices,
    enabled: products.includes('legacy'),
    refetchInterval: LEGACY_REFRESH_MS,
  })
  const tlog = useTlogDevices({ enabled: products.includes('tlog') })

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
      product: 'tlog',
      devices: tlog.data?.map((device) => fromTlog(device)) ?? [],
      isLoading: tlog.isLoading,
      isError: tlog.isError,
      truncated: false,
    },
  ]
  return all.filter((item) => products.includes(item.product))
}
