'use client'

import type { ReactNode } from 'react'

import { LiveStatus } from '@/components/ui/LiveStatus'
import { useMcoldStream } from '@/hooks/useMcoldStream'

export function McoldStreamProvider({ children }: { children: ReactNode }) {
  const status = useMcoldStream()
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <LiveStatus status={status} />
      </div>
      {children}
    </div>
  )
}
