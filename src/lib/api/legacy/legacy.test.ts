import { legacyApiClient } from './client'
import { getLegacyDevice } from './devices'
import { getLegacyAlertHistory } from './notifications'
import { formatLegacyDateTime, formatLegacyTick, legacyInstant } from './time'

jest.mock('./client', () => ({ legacyApiClient: { get: jest.fn() } }))

const get = jest.mocked(legacyApiClient.get)

const device = {
  id: '1',
  sn: 'SN-1',
  name: 'ตู้ยา',
  ward: 'w',
  hospital: 'h',
  minTemp: 2,
  maxTemp: 8,
  adjTemp: 0,
  record: 5,
  token: 'device-secret',
  log: [],
}

beforeEach(() => jest.clearAllMocks())

describe('legacy time', () => {
  // ค่าจาก server คือเวลาไทยที่ติดป้าย Z
  const value = '2026-12-13T23:30:00.000Z'

  it('shows the stored wall clock instead of shifting it again', () => {
    expect(formatLegacyDateTime(value)).toContain('23:30:00')
    expect(formatLegacyDateTime(value)).toContain('13')
  })

  it('converts to the real instant by removing the Bangkok offset', () => {
    expect(legacyInstant(value).toISOString()).toBe('2026-12-13T16:30:00.000Z')
  })

  it('labels long ranges by date and short ones by time', () => {
    const ms = Date.parse(value)
    expect(formatLegacyTick(ms, 60_000)).toContain('23:30')
    expect(formatLegacyTick(ms, 7 * 86_400_000)).not.toContain(':')
  })
})

describe('getLegacyDevice', () => {
  it('picks the exact serial and never keeps the device token', async () => {
    get.mockResolvedValue({
      data: {
        total: 2,
        devices: [{ ...device, sn: 'SN-10' }, device],
      },
    })

    const result = await getLegacyDevice('SN-1')

    expect(result.sn).toBe('SN-1')
    expect(result).not.toHaveProperty('token')
  })

  it('reports a missing device as 404', async () => {
    get.mockResolvedValue({ data: { total: 0, devices: [] } })

    await expect(getLegacyDevice('nope')).rejects.toMatchObject({
      statusCode: 404,
    })
  })
})

describe('getLegacyAlertHistory', () => {
  it('omits the date filter for the last 24 hours', async () => {
    get.mockResolvedValue({ data: [] })

    await getLegacyAlertHistory()
    await getLegacyAlertHistory('2026-12-01')

    expect(get.mock.calls.map((call) => call[1])).toEqual([
      { params: {} },
      { params: { filter: '2026-12-01' } },
    ])
  })
})
