import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { McoldStreamStatus } from '@/components/features/mcold/McoldStreamStatus'
import { isProductEnabled } from '@/lib/products'

export default function McoldLayout({ children }: { children: ReactNode }) {
  if (!isProductEnabled('mcold')) notFound()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <McoldStreamStatus />
      </div>
      {children}
    </div>
  )
}
