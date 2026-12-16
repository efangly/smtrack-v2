import { deviceKey, parseEnabledProducts, smtrackDevicePath } from '.'

describe('parseEnabledProducts', () => {
  it('enables only smtrack by default', () => {
    expect(parseEnabledProducts(undefined)).toEqual(['smtrack'])
    expect(parseEnabledProducts('nope')).toEqual(['smtrack'])
  })

  it('keeps the known names in a fixed order', () => {
    expect(parseEnabledProducts(' tlog, smtrack ,x')).toEqual([
      'smtrack',
      'tlog',
    ])
  })
})

it('namespaces device keys by product', () => {
  expect(deviceKey('legacy', 'A1')).toBe('legacy:A1')
  expect(deviceKey('tlog', 'A1')).toBe('tlog:A1')
})

it('encodes the static name into the smtrack device path', () => {
  expect(smtrackDevicePath('Fridge 1 (a)')).toBe(
    '/smtrack/devices/Fridge%201%20(a)',
  )
})
