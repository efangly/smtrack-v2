import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { McoldStreamProvider } from '@/components/features/mcold/McoldStreamProvider'
import { isProductEnabled } from '@/lib/products'

export default function McoldLayout({ children }: { children: ReactNode }) {
  if (!isProductEnabled('mcold')) notFound()
  return <McoldStreamProvider>{children}</McoldStreamProvider>
}
