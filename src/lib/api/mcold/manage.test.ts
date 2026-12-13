import { ApiError } from '@/lib/apiClient'

import { mcoldApiClient } from './client'
import { configChanges, EMPTY_WIFI, toWifiInput } from './config'
import { getMcoldOta } from './manage'
import type { McoldSettings } from './schemas'

jest.mock('./client', () => ({ mcoldApiClient: { get: jest.fn() } }))

const get = jest.mocked(mcoldApiClient.get)

const settings: McoldSettings = {
  config: { upload_period_s: 300, sample_period_s: 300, buzzer: true },
  editable: ['upload_period_s', 'sample_period_s', 'buzzer'],
  trip_locked: ['sample_period_s'],
}

describe('configChanges', () => {
  it('sends only changed values, typed like the reported ones', () => {
    const result = configChanges(
      { upload_period_s: '600', sample_period_s: '300', buzzer: 'false' },
      settings,
      false,
    )
    expect(result).toEqual({
      changes: { upload_period_s: 600, buzzer: false },
      invalid: [],
    })
  })

  it('leaves trip-locked keys alone while a trip is running', () => {
    expect(
      configChanges({ sample_period_s: '60' }, settings, true).changes,
    ).toEqual({})
  })

  it('flags a non-number instead of sending it', () => {
    expect(configChanges({ upload_period_s: '' }, settings, false)).toEqual({
      changes: {},
      invalid: ['upload_period_s'],
    })
  })
})

describe('toWifiInput', () => {
  it('omits static fields with DHCP', () => {
    expect(
      toWifiInput({ ...EMPTY_WIFI, ssid: 'a', pass: 'p', ip: '1.1.1.1' }),
    ).toEqual({ input: { ssid: 'a', pass: 'p', dhcp: true } })
  })

  it('requires the full static address without DHCP', () => {
    expect(
      toWifiInput({ ...EMPTY_WIFI, ssid: 'a', dhcp: false, ip: '1.1.1.1' }),
    ).toHaveProperty('error')
  })
})

it('treats a missing OTA job as none', async () => {
  get.mockRejectedValueOnce(new ApiError('not found', 404))
  await expect(getMcoldOta('S1')).resolves.toBeNull()

  get.mockRejectedValueOnce(new ApiError('boom', 500))
  await expect(getMcoldOta('S1')).rejects.toThrow('boom')
})
