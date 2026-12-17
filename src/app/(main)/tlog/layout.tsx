import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { TlogStreamStatus } from '@/components/features/tlog/TlogStreamStatus'
import { isProductEnabled } from '@/lib/products'

export default function TlogLayout({ children }: { children: ReactNode }) {
  if (!isProductEnabled('tlog')) notFound()
  return (
    <ProductGuard product="tlog">
      <div className="flex flex-col gap-4">
        <div className="flex justify-end">
          <TlogStreamStatus />
        </div>
        {children}
      </div>
    </ProductGuard>
  )
}
