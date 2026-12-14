import type { LegacyDevice } from '@/lib/api/legacy/devices'
import type { McoldDevice } from '@/lib/api/mcold/schemas'

import { fromLegacy, fromMcold, sortOverview } from './overview'

const legacy: LegacyDevice = {
  id: '1',
  sn: 'L1',
  name: 'ตู้ยา',
  ward: 'W',
  hospital: 'H',
  minTemp: 2,
  maxTemp: 8,
  adjTemp: 0,
  record: 5,
  online: true,
  log: [
    {
      createdAt: '2026-12-13T14:00:00.000Z',
      tempValue: 9,
      door: false,
      plugin: true,
      internet: true,
    },
  ],
}

const mcold: McoldDevice = {
  sn: 'M1',
  tenant_id: 'H',
  department_id: 'W',
  name: '',
  location: '',
  fw_ver: '1',
  online: false,
  last_online_at: null,
  last_seen_at: '2026-12-13T07:00:00.000Z',
  last_status: { temp: { ok: false, c: 99 }, trip: { active: false } },
}

it('reads legacy time as Thai wall-clock and flags out-of-range temperature', () => {
  const summary = fromLegacy(legacy)
  expect(summary.lastSeenAt?.toISOString()).toBe('2026-12-13T07:00:00.000Z')
  expect(summary.alarm).toBe('active')
  expect(summary.currentTemp).toBe(9)
})

it('does not judge a legacy device without limits', () => {
  expect(fromLegacy({ ...legacy, minTemp: 0, maxTemp: 0 }).alarm).toBe(
    'unknown',
  )
})

it('ignores a failed mCOLD probe and `online`', () => {
  const summary = fromMcold(mcold, Date.parse('2026-12-13T07:05:00.000Z'))
  expect(summary.currentTemp).toBeNull()
  expect(summary.connectivity).toBe('live')
  expect(summary.name).toBe('M1')
})

it('puts devices needing attention first', () => {
  const now = Date.parse('2026-12-13T07:05:00.000Z')
  const sorted = sortOverview([fromMcold(mcold, now), fromLegacy(legacy)])
  expect(sorted.map((device) => device.id)).toEqual(['L1', 'M1'])
})
