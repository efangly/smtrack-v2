'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Card } from '@/components/ui/Card'
import { useTlogTrip, useTlogTripRecords } from '@/hooks/useTlogQueries'
import { ALARM_EVENTS, downsample, toTripPoints } from '@/lib/api/tlog/chart'
import { tlogDevicePath } from '@/lib/products'
import { formatDateTime, formatTimeShort } from '@/lib/utils'

import { EVENT_LABELS, tripTitle } from './TlogDeviceDetail'
import { TlogRouteCard } from './TlogRouteCard'

const TABLE_LIMIT = 500

export function TlogTripView({ sn, tripId }: { sn: string; tripId: string }) {
  const trip = useTlogTrip(tripId)
  const records = useTlogTripRecords(tripId)
  const [asTable, setAsTable] = useState(false)

  if (trip.isLoading || records.isLoading) {
    return <span className="loading loading-spinner loading-lg" />
  }
  if (!trip.data || !records.data) {
    return <p className="text-error">ไม่สามารถโหลด trip นี้ได้</p>
  }

  const { points, byTime } = toTripPoints(records.data)
  const data = downsample(points)
  const span = data.length > 1 ? data[data.length - 1].x - data[0].x : 0
  const formatX = (value: number) => {
    if (!byTime) return `#${value}`
    return span > 2 * 86_400_000
      ? new Date(value).toLocaleDateString('th-TH', {
          day: '2-digit',
          month: '2-digit',
        })
      : formatTimeShort(new Date(value))
  }
  const range = records.data.find(
    (record) => record.tempmin !== null && record.tempmax !== null,
  )

  return (
    <div className="flex flex-col gap-4">
      <Link href={tlogDevicePath(sn)} className="link self-start text-sm">
        ← กลับไปอุปกรณ์ {sn}
      </Link>
      <TlogRouteCard records={records.data} />
      <Card
        title={`Trip ${tripTitle(trip.data.trip_date, trip.data.trip_number)}`}
        action={
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={asTable}
            onClick={() => setAsTable((value) => !value)}
          >
            {asTable ? 'ดูกราฟ' : 'ดูตาราง'}
          </button>
        }
      >
        <p className="text-sm text-base-content/70">
          {trip.data.started_at && trip.data.ended_at
            ? `${formatDateTime(trip.data.started_at)} – ${formatDateTime(trip.data.ended_at)}`
            : 'ยังไม่ทราบช่วงเวลา'}
          {' · '}
          {records.data.length} แถว · แจ้งเตือน {trip.data.alarms} ครั้ง
        </p>
        {!trip.data.complete && (
          <div className="alert alert-warning">
            <span>trip นี้ยังอัปโหลดไม่ครบ ข้อมูลอาจมีช่องว่าง</span>
          </div>
        )}
        {!byTime && (
          <div className="alert alert-warning">
            <span>
              อุปกรณ์ไม่รู้เวลาของบางแถว จึงเรียงตามลำดับการบันทึกแทนเวลา
            </span>
          </div>
        )}

        {data.length === 0 ? (
          <p className="text-base-content/60">ไม่มีค่าอุณหภูมิ</p>
        ) : asTable ? (
          <div className="scrollbar-slim max-h-96 overflow-y-auto">
            <table className="table-pin-rows table table-sm">
              <thead>
                <tr>
                  <th>เวลา</th>
                  <th>อุณหภูมิ</th>
                  <th>เหตุการณ์</th>
                </tr>
              </thead>
              <tbody>
                {records.data.slice(0, TABLE_LIMIT).map((record) => (
                  <tr key={record.seq}>
                    <td>
                      {record.timestamp
                        ? formatDateTime(record.timestamp)
                        : `#${record.seq}`}
                    </td>
                    <td className="tabular-nums">
                      {record.temp === null ? '—' : `${record.temp}°C`}
                    </td>
                    <td>
                      {record.event === 'SAMPLE'
                        ? ''
                        : (EVENT_LABELS[record.event] ?? record.event)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {records.data.length > TABLE_LIMIT && (
              <p className="text-xs text-base-content/60">
                แสดง {TABLE_LIMIT} จาก {records.data.length} แถว
              </p>
            )}
          </div>
        ) : (
          <div className="viz-root">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={data}
                margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
              >
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickFormatter={formatX}
                  stroke="var(--chart-axis)"
                  tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
                />
                <YAxis
                  unit="°C"
                  width={48}
                  domain={['auto', 'auto']}
                  stroke="var(--chart-axis)"
                  tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
                />
                <Tooltip
                  labelFormatter={(value) =>
                    byTime
                      ? formatDateTime(new Date(Number(value)))
                      : `#${value}`
                  }
                  formatter={(value) => [`${value}°C`, 'อุณหภูมิ']}
                  contentStyle={{
                    backgroundColor: 'var(--chart-surface)',
                    borderColor: 'var(--chart-grid)',
                  }}
                  labelStyle={{ color: 'var(--chart-text-secondary)' }}
                  itemStyle={{ color: 'var(--chart-text-secondary)' }}
                />
                {range &&
                  [
                    { y: range.tempmin as number, label: 'Min' },
                    { y: range.tempmax as number, label: 'Max' },
                  ].map((limit) => (
                    <ReferenceLine
                      key={limit.label}
                      y={limit.y}
                      ifOverflow="extendDomain"
                      stroke="var(--chart-threshold)"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={{
                        value: limit.label,
                        position: 'insideBottomLeft',
                        fill: 'var(--chart-muted)',
                        fontSize: 9,
                      }}
                    />
                  ))}
                <Line
                  type="linear"
                  dataKey="temp"
                  stroke="var(--chart-series-temp)"
                  strokeWidth={2}
                  dot={data.length === 1}
                  isAnimationActive={false}
                />
                {data
                  .filter((point) => ALARM_EVENTS.includes(point.event))
                  .map((point) => (
                    <ReferenceDot
                      key={point.x}
                      x={point.x}
                      y={point.temp}
                      r={5}
                      fill="var(--color-error)"
                      stroke="var(--chart-surface)"
                      strokeWidth={2}
                    />
                  ))}
              </LineChart>
            </ResponsiveContainer>
            <p className="text-xs text-base-content/60">
              จุดกลม = แจ้งเตือน · เส้นประ = ช่วงปกติของ trip
            </p>
          </div>
        )}
      </Card>
    </div>
  )
}
