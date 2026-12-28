import { groupStops, toTripRoute } from './route'
import { TlogRecordSchema, type TlogRecord } from './schemas'

const record = (seq: number, extra: Partial<TlogRecord> = {}): TlogRecord => ({
  trip_id: 't1',
  seq,
  timestamp: null,
  event: 'SAMPLE',
  temp: 4,
  tempmin: 2,
  tempmax: 8,
  alarm: '',
  gnssstate: 'fix',
  latitude: 13.7,
  longitude: 100.5,
  ...extra,
})

describe('toTripRoute', () => {
  it('keeps only usable positions, in seq order', () => {
    const { route } = toTripRoute([
      record(5, { gnssstate: 'last' }),
      record(1),
      record(2, { gnssstate: 'none' }),
      record(3, { latitude: null }),
      record(4, { longitude: 181 }),
      record(6, { latitude: undefined, longitude: undefined }),
    ])
    expect(route.map((point) => point.seq)).toEqual([1, 5])
  })

  it('thins a long route but keeps both ends and every alarm', () => {
    const records = Array.from({ length: 2000 }, (_, seq) =>
      record(seq, {
        latitude: 13 + seq / 1000,
        ...(seq === 1001 && { event: 'ALARM_HIGH' }),
      }),
    )
    const { route, stops } = toTripRoute(records)
    expect(route).toHaveLength(500)
    expect(route[0].seq).toBe(0)
    expect(route[499].seq).toBe(1999)
    expect(stops.filter((stop) => stop.alarm).map((stop) => stop.seq)).toEqual([
      1001,
    ])
  })

  it('numbers places in travel order, merging consecutive readings', () => {
    const { stops } = toTripRoute([
      record(1),
      record(2, { latitude: 13.70001 }),
      record(3, { latitude: 13.71 }),
      record(4, { latitude: 13.71, event: 'ALARM_LOW', temp: 1 }),
      record(5),
    ])
    expect(stops.map(({ no, seq, alarm }) => [no, seq, alarm])).toEqual([
      [1, 1, null],
      [2, 3, 'ALARM_LOW'],
      [3, 5, null],
    ])
    expect(stops[1].temp).toBe(1)
  })

  it('marks only temperature alarms that have a position', () => {
    const { stops } = toTripRoute([
      record(1, { event: 'ALARM_LOW' }),
      record(2, { event: 'ALARM_PROBE', latitude: 13.8 }),
      record(3, { event: 'ALARM_HIGH', gnssstate: 'none' }),
    ])
    expect(stops.map((stop) => stop.alarm)).toEqual(['ALARM_LOW', null])
  })

  it('hides crowded numbers but never the start or the end', () => {
    const { stops } = toTripRoute(
      [13.7, 13.71, 13.72, 13.7].map((latitude, seq) =>
        record(seq, { latitude }),
      ),
    )
    const at = (x: number) => ({ x, y: 0 })
    const groups = groupStops(stops, [at(0), at(5), at(100), at(0)], 24)
    expect(groups.map((group) => group.map((stop) => stop.no))).toEqual([
      [1, 4],
      [3],
    ])
  })

  it('survives a position of the wrong type', () => {
    const parsed = TlogRecordSchema.parse({
      ...record(1),
      latitude: 'x',
    })
    expect(toTripRoute([parsed]).route).toEqual([])
  })
})
