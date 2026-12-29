import { canManageSystemFiles } from '@/lib/permissions'

import {
  getBreadcrumbs,
  getNavGroups,
  getNavItem,
  SETTINGS_ITEM,
} from './navItems'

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

it('links a tlog trip back to its device and the device list', () => {
  const title = 'อุปกรณ์ tlog'
  expect(getBreadcrumbs('/tlog/devices', title)).toEqual([{ label: title }])
  expect(getBreadcrumbs('/tlog/devices/A%201', title)).toEqual([
    { label: title, href: '/tlog/devices' },
    { label: 'A 1' },
  ])
  expect(getBreadcrumbs('/tlog/devices/A%201/trips/t1', title)).toEqual([
    { label: title, href: '/tlog/devices' },
    { label: 'A 1', href: '/tlog/devices/A%201' },
    { label: 'Trip' },
  ])
})

it('ends smtrack and legacy device pages with the device id', () => {
  expect(getBreadcrumbs('/smtrack/devices/Fridge%201', 'อุปกรณ์')).toEqual([
    { label: 'อุปกรณ์', href: '/smtrack/devices' },
    { label: 'Fridge 1' },
  ])
  expect(getBreadcrumbs('/legacy/devices/L1', 'อุปกรณ์รุ่นเดิม')).toEqual([
    { label: 'อุปกรณ์รุ่นเดิม', href: '/legacy/devices' },
    { label: 'L1' },
  ])
})

it('prefers the device name over the id in the url', () => {
  const path = '/smtrack/devices/DEV-1'
  expect(getBreadcrumbs(path, 'อุปกรณ์', 'ตู้เย็น 1').at(-1)).toEqual({
    label: 'ตู้เย็น 1',
  })
  expect(getBreadcrumbs(path, 'อุปกรณ์', null).at(-1)).toEqual({
    label: 'DEV-1',
  })
})
