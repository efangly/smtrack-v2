import { getNavGroups, getNavItem } from './navItems'

describe('getNavGroups', () => {
  it('groups menu items by product', () => {
    expect(getNavGroups(['smtrack']).map((group) => group.title)).toEqual([
      'เมนูหลัก',
      'SMtrack',
    ])
  })

  it('adds the legacy pages with labels of their own', () => {
    const items = getNavGroups(['smtrack', 'legacy']).flatMap((g) => g.items)
    expect(new Set(items.map((item) => item.label)).size).toBe(items.length)
    expect(items.map((item) => item.href)).toContain('/legacy/devices')
  })

  it('omits disabled products', () => {
    expect(getNavGroups([]).map((g) => g.title)).toEqual(['เมนูหลัก'])
    expect(getNavGroups(['mcold']).map((g) => g.title)).toEqual([
      'เมนูหลัก',
      'mCOLD',
    ])
  })
})

it('names a device detail page after its list', () => {
  expect(getNavItem('/smtrack/devices/Fridge%201')?.label).toBe('อุปกรณ์')
})
