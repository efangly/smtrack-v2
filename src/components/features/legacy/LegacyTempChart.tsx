'use client'

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { LegacyGraphPoint } from '@/lib/api/legacy/graph'
import { formatLegacyDateTime, formatLegacyTick } from '@/lib/api/legacy/time'

export function LegacyTempChart({
  points,
  minTemp,
  maxTemp,
}: {
  points: LegacyGraphPoint[]
  minTemp?: number
  maxTemp?: number
}) {
  // แกนเวลาเป็นตัวเลข ช่วงที่ไม่มีข้อมูลจึงกว้างตามจริง ไม่ถูกบีบ
  const data = points.map((point) => ({
    time: Date.parse(point.time),
    temp: point.temp,
  }))
  const span = data.length > 1 ? data[data.length - 1].time - data[0].time : 0
  const showLimits =
    minTemp !== undefined && maxTemp !== undefined && maxTemp > minTemp
  const limits = showLimits
    ? [
        { value: minTemp, label: 'Min' },
        { value: maxTemp, label: 'Max' },
      ]
    : []

  return (
    <div className="viz-root">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        >
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="time"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickCount={7}
            tickFormatter={(value: number) => formatLegacyTick(value, span)}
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
            labelFormatter={(value) => formatLegacyDateTime(Number(value))}
            formatter={(value) => [`${Number(value).toFixed(2)}°C`, 'อุณหภูมิ']}
            contentStyle={{
              backgroundColor: 'var(--chart-surface)',
              borderColor: 'var(--chart-grid)',
            }}
            labelStyle={{ color: 'var(--chart-text-secondary)' }}
            itemStyle={{ color: 'var(--chart-text-secondary)' }}
          />
          {limits.map((limit) => (
            <ReferenceLine
              key={limit.label}
              y={limit.value}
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
            type="monotone"
            dataKey="temp"
            stroke="var(--chart-series-temp)"
            strokeWidth={2}
            dot={data.length === 1}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
