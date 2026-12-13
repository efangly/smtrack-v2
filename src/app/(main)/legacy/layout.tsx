import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { isProductEnabled } from '@/lib/products'

export default function LegacyLayout({ children }: { children: ReactNode }) {
  if (!isProductEnabled('legacy')) notFound()
  return children
}
