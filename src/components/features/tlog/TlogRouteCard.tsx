'use client'

import dynamic from 'next/dynamic'
import { useMemo, useState } from 'react'

import { Card } from '@/components/ui/Card'
import { toTripRoute } from '@/lib/api/tlog/route'
import type { TlogRecord } from '@/lib/api/tlog/schemas'

// Leaflet แตะ `window` ตั้งแต่ import จึงโหลดเฉพาะในเบราว์เซอร์
const TlogRouteMap = dynamic(() => import('./TlogRouteMap'), {
  ssr: false,
  loading: () => <span className="loading loading-spinner loading-md" />,
})

const LEGEND = [
  { label: 'จุดเริ่ม', className: 'bg-[#16a34a]' },
  { label: 'จุดสุดท้าย', className: 'bg-[#2563eb]' },
  { label: 'อุณหภูมิสูง/ต่ำ', className: 'bg-[#dc2626]' },
]

export function TlogRouteCard({ records }: { records: TlogRecord[] }) {
  const { route, stops } = useMemo(() => toTripRoute(records), [records])
  const [fullscreen, setFullscreen] = useState(false)

  if (route.length === 0) return null

  return (
    <Card
      title="เส้นทาง"
      description={`ตัวเลขคือลำดับการเดินทาง (${stops.length} ตำแหน่ง) กดที่หมุดเพื่อดูเวลา ซูมเข้าเพื่อดูเลขที่ซ่อนอยู่`}
      action={
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setFullscreen(true)}
        >
          ดูแผนที่เต็มจอ
        </button>
      }
    >
      <TlogRouteMap
        route={route}
        stops={stops}
        className="h-72 w-full rounded-box"
      />
      <ul className="flex flex-wrap gap-4 text-xs text-base-content/60">
        {LEGEND.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-full ${item.className}`} />
            {item.label}
          </li>
        ))}
      </ul>

      {/* mount เมื่อเปิดเท่านั้น Leaflet ต้องรู้ขนาดจริงของกล่องตอนสร้าง */}
      {fullscreen && (
        <dialog
          ref={(dialog) => {
            if (dialog && !dialog.open) dialog.showModal()
          }}
          className="modal"
          aria-label="แผนที่เส้นทาง"
          onClose={() => setFullscreen(false)}
        >
          <div className="modal-box flex h-[90dvh] w-11/12 max-w-none flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">แผนที่เส้นทาง</h3>
              <form method="dialog">
                <button className="btn btn-sm">ปิด</button>
              </form>
            </div>
            <TlogRouteMap
              route={route}
              stops={stops}
              interactive
              className="min-h-0 w-full flex-1 rounded-box"
            />
          </div>
        </dialog>
      )}
    </Card>
  )
}
