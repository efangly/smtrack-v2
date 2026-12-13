import { getNavGroups, getNavItem } from './navItems'

describe('getNavGroups', () => {
  it('groups menu items by product', () => {
    expect(getNavGroups(['smtrack']).map((group) => group.title)).toEqual([
      'เมนูหลัก',
      'SMtrack',
    ])
  })

  it('omits products that are disabled or have no pages yet', () => {
    expect(getNavGroups(['legacy', 'mcold']).map((g) => g.title)).toEqual([
      'เมนูหลัก',
    ])
  })
})

it('names a device detail page after its list', () => {
  expect(getNavItem('/smtrack/devices/Fridge%201')?.label).toBe('อุปกรณ์')
})
