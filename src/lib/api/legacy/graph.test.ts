import { probeNames, toProbeRows } from './graph'

const points = [
  { time: '2026-01-01T00:00:00.000Z', temp: -20, probe: 'B' },
  { time: '2026-01-01T00:00:00.000Z', temp: 4, probe: 'A.1' },
  { time: '2026-01-01T00:05:00.000Z', temp: 5, probe: 'A.1' },
]

describe('legacy graph probes', () => {
  it('แยกค่าของแต่ละโพรบคนละคอลัมน์ และรวมเวลาเดียวกันเป็นแถวเดียว', () => {
    const probes = probeNames(points)

    expect(probes).toEqual(['A.1', 'B'])
    expect(toProbeRows(points, probes)).toEqual([
      { time: Date.parse(points[0].time), p0: 4, p1: -20 },
      { time: Date.parse(points[2].time), p0: 5 },
    ])
  })

  it('ข้อมูลจาก server รุ่นที่ยังไม่ส่ง probe ยังเป็นเส้นเดียว', () => {
    const old = [{ time: points[0].time, temp: 4 }]

    expect(probeNames(old)).toEqual(['-'])
  })
})
