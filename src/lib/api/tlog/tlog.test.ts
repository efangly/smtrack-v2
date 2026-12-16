import { QueryClient } from '@tanstack/react-query'

import { useTlogAlarmStore } from '@/store/useTlogAlarmStore'

import { downsample, toTripPoints, type TripPoint } from './chart'
import { tlogApiClient } from './client'
import { getAllPages } from './devices'
import {
  TlogDeviceSchema,
  TlogRecordSchema,
  type TlogDevice,
  type TlogRecord,
} from './schemas'
import { createSseParser, type SseFrame } from './sse'
import { tlogConnectivity } from './status'
import { applyTlogFrame } from './stream'

jest.mock('./client', () => ({ tlogApiClient: { get: jest.fn() } }))

const get = jest.mocked(tlogApiClient.get)

const record = (
  seq: number,
  extra: Partial<TlogRecord> = {},
): TlogRecord => ({
  trip_id: 't',
  seq,
  timestamp: new Date(Date.UTC(2026, 11, 13, 10, seq)).toISOString(),
  event: 'SAMPLE',
  temp: 5,
  tempmin: 2,
  tempmax: 8,
  alarm: '',
  ...extra,
})

const device = {
  sn: 'S1',
  tenant_id: 'h',
  department_id: 'w',
  name: '',
  location: '',
  fw_ver: '',
  online: false,
  last_online_at: null,
  last_seen_at: null,
}

describe('tlogConnectivity', () => {
  const now = Date.parse('2026-12-13T12:00:00Z')

  it('uses the age of last_seen_at across mixed offsets', () => {
    expect(tlogConnectivity('2026-12-13T18:50:00+07:00', now)).toBe('live')
    expect(tlogConnectivity('2026-12-13T06:00:00Z', now)).toBe('stale')
    expect(tlogConnectivity('2026-12-13T04:00:00Z', now)).toBe('lost')
    expect(tlogConnectivity(null, now)).toBe('unknown')
  })
})

describe('trip points', () => {
  it('skips rows without a temperature', () => {
    const { points, byTime } = toTripPoints([
      record(0),
      record(1, { temp: null }),
    ])
    expect(byTime).toBe(true)
    expect(points).toHaveLength(1)
  })

  it('falls back to seq for the whole trip when a clock is unknown', () => {
    const { points, byTime } = toTripPoints([
      record(0),
      record(1, { timestamp: null }),
    ])
    expect(byTime).toBe(false)
    expect(points.map((point) => point.x)).toEqual([0, 1])
  })

  it('keeps extremes and alarms when thinning', () => {
    const points: TripPoint[] = Array.from({ length: 2900 }, (_, x) => ({
      x,
      temp: 5,
      event: 'SAMPLE',
    }))
    points[1234].temp = 30
    points[2000].event = 'ALARM_HIGH'

    const thinned = downsample(points)

    expect(thinned.length).toBeLessThan(700)
    expect(thinned).toContain(points[1234])
    expect(thinned).toContain(points[2000])
  })
})

it('reads every page because the API has no total', async () => {
  get
    .mockResolvedValueOnce({
      data: Array.from({ length: 1000 }, (_, i) => record(i)),
    })
    .mockResolvedValueOnce({ data: [record(1000)] })

  await expect(getAllPages('/x', TlogRecordSchema)).resolves.toHaveLength(1001)
  expect(get.mock.calls[1][1]).toEqual({
    params: { limit: 1000, offset: 1000 },
  })
})

it('survives an unexpected last_status field type', () => {
  const parsed = TlogDeviceSchema.parse({
    ...device,
    last_status: { temp: 'broken', power: { soc: 50 } },
  })
  expect(parsed.last_status?.temp).toBeUndefined()
  expect(parsed.last_status?.power?.soc).toBe(50)
})

describe('stream', () => {
  it('parses frames split across chunks and ignores pings', () => {
    const frames: SseFrame[] = []
    const push = createSseParser((frame) => frames.push(frame))

    push(': connected\n\nevent: sta')
    push('tus\ndata: {"a":1}\n\n: ping\n\n')

    expect(frames).toEqual([{ event: 'status', data: '{"a":1}' }])
  })

  it('patches the cached device and reports alarms', () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData<TlogDevice[]>(['tlog', 'devices'], [device])
    const frame = (event: string, payload: unknown) => ({
      event,
      data: JSON.stringify({ sn: 'S1', time: '2026-12-13T12:00:00Z', payload }),
    })

    applyTlogFrame(
      queryClient,
      frame('status', { temp: { ok: true, c: 4.5 } }),
    )
    applyTlogFrame(queryClient, frame('online', { online: true }))

    const [updated] = queryClient.getQueryData<TlogDevice[]>([
      'tlog',
      'devices',
    ])!
    expect(updated.last_status?.temp?.c).toBe(4.5)
    expect(updated.last_seen_at).toBe('2026-12-13T12:00:00Z')
    expect(updated.online).toBe(true)
    expect(applyTlogFrame(queryClient, frame('alarm', {}))).toBe('S1')
  })

  it('records each alarm once', () => {
    useTlogAlarmStore.getState().clear()
    const alarm = {
      event: 'alarm',
      data: JSON.stringify({
        sn: 'S1',
        time: '2026-12-13T12:00:00Z',
        payload: { trip_id: 't', seq: 2, event: 'ALARM_HIGH', temp: 9.1 },
      }),
    }

    applyTlogFrame(new QueryClient(), alarm)
    applyTlogFrame(new QueryClient(), alarm)

    expect(useTlogAlarmStore.getState().items).toHaveLength(1)
  })

  it('moves the cached OTA job along', () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(['tlog', 'ota', 'S1'], {
      version: '2',
      filename: 'f.bin',
      state: 'pending',
      pct: 0,
      updated_at: '2026-12-13T11:00:00Z',
    })

    applyTlogFrame(queryClient, {
      event: 'ota',
      data: JSON.stringify({
        sn: 'S1',
        time: '2026-12-13T12:00:00Z',
        payload: { state: 'downloading', pct: 40 },
      }),
    })

    expect(queryClient.getQueryData(['tlog', 'ota', 'S1'])).toMatchObject({
      state: 'downloading',
      pct: 40,
    })
  })
})
