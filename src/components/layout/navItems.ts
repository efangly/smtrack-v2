import {
  Archive,
  Bell,
  Building2,
  Cpu,
  History,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Snowflake,
  UploadCloud,
  UserCircle,
  Users,
  Volume2,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

import {
  canManageDevices,
  canManageTenants,
  canManageService,
  canManageSystemFiles,
  canManageUsers,
  type PermissionSubject,
} from '@/lib/permissions'
import {
  PRODUCT_LABELS,
  tlogDevicePath,
  type ProductId,
} from '@/lib/products'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  /** ชื่อเมนูตาม label profile — `label` เป็นค่าก่อน hydrate */
  word?: 'tenant'
  /** เมนูย่อยที่กางอยู่ใต้เมนูนี้ */
  children?: NavItem[]
  /** หน้าของระบบเดียว — ซ่อนเมื่อผู้ใช้เข้าระบบนั้นไม่ได้ */
  product?: ProductId
  /** ถ้ากำหนดไว้ เมนูจะโชว์เฉพาะผู้ใช้ที่ผ่านเงื่อนไข (ไม่กำหนด = ทุกคนเห็น) */
  can?: (user: PermissionSubject) => boolean
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

const OVERVIEW_ITEM: NavItem = {
  href: '/',
  label: 'ภาพรวม',
  icon: LayoutDashboard,
}

// เมนูของแต่ละระบบ
const PRODUCT_NAV_ITEMS: Record<ProductId, NavItem[]> = {
  smtrack: [
    { href: '/smtrack/devices', label: 'อุปกรณ์', icon: Cpu },
    { href: '/notifications', label: 'การแจ้งเตือน', icon: Bell },
    {
      href: '/repairs',
      label: 'แจ้งซ่อม',
      icon: Wrench,
      can: canManageService,
    },
    {
      href: '/warranty',
      label: 'จัดการประกัน',
      icon: ShieldCheck,
      can: canManageService,
    },
  ],
  // ชื่อต้องไม่ซ้ำกับเมนูของ SMtrack
  legacy: [
    { href: '/legacy/devices', label: 'อุปกรณ์รุ่นเดิม', icon: Cpu },
    {
      href: '/legacy/notifications',
      label: 'ประวัติแจ้งเตือนรุ่นเดิม',
      icon: History,
    },
  ],
  tlog: [
    { href: '/tlog/devices', label: 'อุปกรณ์ tlog', icon: Snowflake },
  ],
}

/** กลุ่มเมนูหลัก: ภาพรวม แล้วตามด้วยหนึ่งกลุ่มต่อระบบที่ผู้ใช้เข้าได้ */
export function getNavGroups(products: ProductId[]): NavGroup[] {
  return [
    { title: 'เมนูหลัก', items: [OVERVIEW_ITEM] },
    ...products.map((product) => ({
      title: PRODUCT_LABELS[product],
      items: PRODUCT_NAV_ITEMS[product],
    })),
  ].filter((group) => group.items.length > 0)
}

export const SETTINGS_ITEM: NavItem = {
  href: '/settings',
  label: 'ตั้งค่า',
  icon: Settings,
  children: [
    { href: '/settings/account', label: 'บัญชีของฉัน', icon: UserCircle },
    {
      href: '/settings/notifications',
      label: 'เสียงแจ้งเตือน',
      icon: Volume2,
    },
    {
      href: '/settings/users',
      label: 'ผู้ใช้งาน',
      icon: Users,
      can: canManageUsers,
    },
    {
      href: '/settings/tenants',
      label: 'องค์กร',
      word: 'tenant',
      icon: Building2,
      can: canManageTenants,
    },
    {
      href: '/settings/devices',
      label: 'จัดการอุปกรณ์',
      icon: Cpu,
      product: 'smtrack',
      can: canManageDevices,
    },
    {
      href: '/settings/firmware',
      label: 'เฟิร์มแวร์',
      icon: UploadCloud,
      product: 'smtrack',
      can: canManageSystemFiles,
    },
    {
      href: '/settings/firmware/tlog',
      label: 'เฟิร์มแวร์ tlog',
      icon: UploadCloud,
      product: 'tlog',
      can: canManageSystemFiles,
    },
    {
      href: '/settings/backup',
      label: 'Backup / Archive',
      icon: Archive,
      product: 'smtrack',
      can: canManageSystemFiles,
    },
    {
      href: '/settings/backup/legacy',
      label: 'Archive รุ่นเดิม',
      icon: Archive,
      product: 'legacy',
      can: canManageSystemFiles,
    },
  ],
}

// รวมเมนูย่อยเข้าไปด้วย เพื่อให้ getNavItem หาชื่อหน้าของ /settings/* ได้ —
// การ match แบบ exact ถูกลองก่อน จึงไม่ถูก /settings ตัวแม่กลืนไป
const ALL_ITEMS = [
  OVERVIEW_ITEM,
  ...Object.values(PRODUCT_NAV_ITEMS).flat(),
  SETTINGS_ITEM,
  ...(SETTINGS_ITEM.children ?? []),
]

/** ใช้ทำชื่อหน้าใน topbar — รองรับ path ย่อยอย่าง /smtrack/devices/<staticName> ด้วย */
export function getNavItem(pathname: string): NavItem | undefined {
  const exact = ALL_ITEMS.find((item) => item.href === pathname)
  if (exact) return exact
  return ALL_ITEMS.find(
    (item) => item.href !== '/' && pathname.startsWith(`${item.href}/`),
  )
}

export interface Crumb {
  label: string
  /** ไม่มี = หน้าปัจจุบัน */
  href?: string
}

// หน้าย่อยของรายการเหล่านี้คือ `<list>/<รหัสเครื่อง>` จึงแสดงรหัสต่อท้าย
const DEVICE_LIST_PATHS = ['/smtrack/devices', '/legacy/devices', '/tlog/devices']

/** ส่วนของ breadcrumb ที่ต่อจากชื่อระบบใน topbar — `title` คือชื่อเมนูของหน้านั้น */
export function getBreadcrumbs(
  pathname: string,
  title: string,
  /** ใช้แทนรหัสเครื่องใน URL เมื่อรู้ชื่ออุปกรณ์ */
  deviceName?: string | null,
): Crumb[] {
  const item = getNavItem(pathname)
  if (!item || item.href === pathname) return [{ label: title }]

  const list = { label: title, href: item.href }
  if (!DEVICE_LIST_PATHS.includes(item.href)) return [list]

  const [sn, section] = pathname.slice(item.href.length + 1).split('/')
  // smtrack ใช้ staticName, legacy กับ tlog ใช้ sn — มีแค่ tlog ที่มีหน้า trip
  const serial = decodeURIComponent(sn)
  if (section !== 'trips') return [list, { label: deviceName || serial }]
  return [
    list,
    { label: serial, href: tlogDevicePath(serial) },
    { label: 'Trip' },
  ]
}
