'use client'

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  probeNames,
  toProbeRows,
  type LegacyGraphPoint,
} from '@/lib/api/legacy/graph'
import { formatLegacyDateTime, formatLegacyTick } from '@/lib/api/legacy/time'

/** จำนวนเส้นสูงสุดที่ยังแยกสีกันออก — เกินนี้ให้ผู้เรียกส่งมาทีละโพรบ */
export const MAX_PROBE_LINES = 4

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
  const probes = probeNames(points)
  const data = toProbeRows(points, probes)
  const single = probes.length <= 1
  const span =
    data.length > 1
      ? Number(data[data.length - 1].time) - Number(data[0].time)
      : 0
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
            formatter={(value, name) => [
              `${Number(value).toFixed(2)}°C`,
              single ? 'อุณหภูมิ' : name,
            ]}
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
          {!single && (
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value) => (
                <span style={{ color: 'var(--chart-text-secondary)' }}>
                  {value}
                </span>
              )}
            />
          )}
          {probes.map((probe, index) => (
            <Line
              key={probe}
              type="monotone"
              dataKey={`p${index}`}
              name={probe}
              stroke={
                single
                  ? 'var(--chart-series-temp)'
                  : `var(--chart-probe-${index + 1})`
              }
              strokeWidth={2}
              // เวลาของแต่ละโพรบไม่ตรงกัน แถวของโพรบอื่นจึงเป็นช่องว่างของเส้นนี้
              connectNulls
              dot={data.length === 1}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
