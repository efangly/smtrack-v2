'use client'

import { useState } from 'react'

import { Card } from '@/components/ui/Card'
import { useLegacyGraph } from '@/hooks/useLegacyQueries'
import { formatLegacyDateTime } from '@/lib/api/legacy/time'

import { LegacyTempChart } from './LegacyTempChart'

const RANGES = [
  { value: 'day', label: '1 วัน' },
  { value: 'week', label: '7 วัน' },
  { value: 'month', label: '30 วัน' },
  { value: 'custom', label: 'กำหนดเอง' },
]

export function LegacyGraphCard({
  sn,
  minTemp,
  maxTemp,
}: {
  sn: string
  minTemp?: number
  maxTemp?: number
}) {
  const [range, setRange] = useState('day')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [asTable, setAsTable] = useState(false)

  const filter =
    range !== 'custom' ? range : from && to && from <= to ? `${from},${to}` : ''
  const { data, isLoading, isError } = useLegacyGraph(sn, filter)

  return (
    <Card
      title="กราฟอุณหภูมิ"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="select select-sm select-bordered w-auto"
            aria-label="ช่วงเวลา"
            value={range}
            onChange={(event) => setRange(event.target.value)}
          >
            {RANGES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={asTable}
            onClick={() => setAsTable((value) => !value)}
          >
            {asTable ? 'ดูกราฟ' : 'ดูตาราง'}
          </button>
        </div>
      }
    >
      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            type="date"
            className="input input-sm input-bordered"
            aria-label="จากวันที่"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
          <span>ถึง</span>
          <input
            type="date"
            className="input input-sm input-bordered"
            aria-label="ถึงวันที่"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
          <span className="text-xs text-base-content/60">
            ข้อมูลเก่ากว่าประมาณ 60 วันถูกย้ายไป archive
          </span>
        </div>
      )}

      {!filter ? (
        <p className="text-base-content/60">เลือกวันที่เริ่มต้นและสิ้นสุด</p>
      ) : isLoading ? (
        <span className="loading loading-spinner loading-md" />
      ) : isError ? (
        <p className="text-error">ไม่สามารถโหลดกราฟได้</p>
      ) : !data || data.length === 0 ? (
        <p className="text-base-content/60">ไม่มีข้อมูลในช่วงนี้</p>
      ) : asTable ? (
        <div className="scrollbar-slim max-h-72 overflow-y-auto">
          <table className="table-pin-rows table table-sm">
            <thead>
              <tr>
                <th>เวลา</th>
                <th>อุณหภูมิ</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((point) => (
                <tr key={point.time}>
                  <td>{formatLegacyDateTime(point.time)}</td>
                  <td className="tabular-nums">
                    {point.temp === null ? '—' : `${point.temp.toFixed(2)}°C`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <LegacyTempChart points={data} minTemp={minTemp} maxTemp={maxTemp} />
      )}
    </Card>
  )
}
