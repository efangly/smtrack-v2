import {
  toChanges,
  toCreateInput,
  toFormValues,
} from '@/components/features/legacy/deviceForm'
import type { Tenant } from '@/lib/api/tenants'

import {
  exportBlocker,
  currentBangkokMonth,
  exportLegacyMonth,
} from './archive'
import { legacyApiClient } from './client'
import {
  createLegacyDevice,
  deleteLegacyDevice,
  updateLegacyDevice,
} from './devices'

jest.mock('./client', () => ({
  legacyApiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}))

const api = jest.mocked(legacyApiClient)

const tenant = {
  id: 'h1',
  name: 'รพ.หนึ่ง',
  departments: [{ id: 'w1', name: 'ICU' }],
} as Tenant

const device = {
  id: '1',
  sn: 'SN 1',
  name: 'ตู้',
  hospital: 'h1',
  ward: 'other-tenant-ward',
  minTemp: 2,
  maxTemp: 8,
  adjTemp: 0,
  record: 5,
  log: [],
}

beforeEach(() => jest.clearAllMocks())
afterEach(() => {
  delete process.env.NEXT_PUBLIC_LEGACY_WRITES_ENABLED
})

describe('write switch', () => {
  it('sends nothing while writes are disabled', async () => {
    const calls = [
      () => createLegacyDevice(toCreateInput(toFormValues(device), tenant)),
      () => updateLegacyDevice('SN 1', { name: 'x' }),
      () => deleteLegacyDevice('SN 1'),
      () => exportLegacyMonth('2025-03'),
    ]
    for (const call of calls) await expect(call()).rejects.toThrow('ปิดอยู่')

    expect(api.post).not.toHaveBeenCalled()
    expect(api.put).not.toHaveBeenCalled()
    expect(api.delete).not.toHaveBeenCalled()
  })

  it('encodes the serial once enabled', async () => {
    process.env.NEXT_PUBLIC_LEGACY_WRITES_ENABLED = 'true'
    await deleteLegacyDevice('SN 1/2')
    expect(api.delete).toHaveBeenCalledWith('/device/SN%201%2F2')
  })
})

describe('exportBlocker', () => {
  // 20:00 UTC ของ 30 พ.ย. = 03:00 ของ 1 ธ.ค. ในไทย
  const now = new Date('2026-11-30T20:00:00Z')
  const archived = [{ month: '2026-10', sizeBytes: 1, restored: false }]

  it('follows the Bangkok calendar', () => {
    expect(currentBangkokMonth(now)).toBe('2026-12')
    expect(exportBlocker('2026-11', archived, now)).toBeNull()
  })

  it('refuses unfinished months and months that already have a file', () => {
    expect(exportBlocker('2026-12', archived, now)).toContain('จบแล้ว')
    expect(exportBlocker('2026-10', archived, now)).toContain('เขียนทับ')
    expect(exportBlocker('', archived, now)).not.toBeNull()
  })
})

describe('device form', () => {
  it('leaves an unchanged affiliation alone, even one auth does not list', () => {
    const values = { ...toFormValues(device), maxTemp: 10 }
    expect(toChanges(values, device, tenant)).toEqual({ maxTemp: 10 })
  })

  it('sends ids together with names when the department changes', () => {
    const values = { ...toFormValues(device), ward: 'w1' }
    expect(toChanges(values, device, tenant)).toEqual({
      hospital: 'h1',
      hospitalName: 'รพ.หนึ่ง',
      ward: 'w1',
      wardName: 'ICU',
    })
  })
})
