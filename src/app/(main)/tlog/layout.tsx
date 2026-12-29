import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { isProductEnabled } from '@/lib/products'

export default function TlogLayout({ children }: { children: ReactNode }) {
  if (!isProductEnabled('tlog')) notFound()
  return <ProductGuard product="tlog">{children}</ProductGuard>
}
