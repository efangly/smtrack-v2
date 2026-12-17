import {
  availableProducts,
  deviceKey,
  parseEnabledProducts,
  smtrackDevicePath,
  tenantsWithProduct,
  type ProductId,
} from '.'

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

describe('availableProducts', () => {
  const all: ProductId[] = ['smtrack', 'legacy', 'tlog']

  it('is what both the deployment and the tenant have', () => {
    expect(availableProducts({ products: ['tlog', 'smtrack'] }, all)).toEqual([
      'smtrack',
      'tlog',
    ])
    expect(availableProducts({ products: ['legacy'] }, ['smtrack'])).toEqual([])
    expect(availableProducts({ products: [] }, all)).toEqual([])
  })

  it('follows the deployment when the token has no products claim', () => {
    expect(availableProducts({}, all)).toEqual(all)
    expect(availableProducts(null, all)).toEqual(all)
  })
})

it('offers only tenants with the product, plus the one already chosen', () => {
  const tenants = [
    { id: 'a', products: ['smtrack'] },
    { id: 'b', products: ['tlog'] },
    { id: 'c', products: [] },
    { id: 'old-auth' },
  ]
  const ids = (keep?: string) =>
    tenantsWithProduct(tenants, 'smtrack', keep).map((tenant) => tenant.id)
  expect(ids()).toEqual(['a', 'old-auth'])
  expect(ids('c')).toEqual(['a', 'c', 'old-auth'])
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
