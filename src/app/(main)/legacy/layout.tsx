import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { isProductEnabled } from '@/lib/products'

export default function LegacyLayout({ children }: { children: ReactNode }) {
  if (!isProductEnabled('legacy')) notFound()
  return <ProductGuard product="legacy">{children}</ProductGuard>
}
