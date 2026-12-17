import { canManageSystemFiles } from '@/lib/permissions'

import { getNavGroups, getNavItem, SETTINGS_ITEM } from './navItems'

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
    expect(getNavGroups(['tlog']).map((g) => g.title)).toEqual([
      'เมนูหลัก',
      'tlog',
    ])
  })
})

it('names a device detail page after its list', () => {
  expect(getNavItem('/smtrack/devices/Fridge%201')?.label).toBe('อุปกรณ์')
})

it('keeps backup and firmware pages in the settings menu, for SUPER only', () => {
  const main = getNavGroups(['smtrack', 'legacy', 'tlog']).flatMap((g) => g.items)
  expect(main.filter((item) => /backup|firmware/.test(item.href))).toEqual([])

  const files = (SETTINGS_ITEM.children ?? []).filter((item) =>
    /backup|firmware/.test(item.href),
  )
  expect(files).toHaveLength(4)
  expect(files.every((item) => item.can === canManageSystemFiles)).toBe(true)
})
