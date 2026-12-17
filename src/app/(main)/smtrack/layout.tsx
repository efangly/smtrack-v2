import type { ReactNode } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'

export default function SmtrackLayout({ children }: { children: ReactNode }) {
  return <ProductGuard product="smtrack">{children}</ProductGuard>
}
