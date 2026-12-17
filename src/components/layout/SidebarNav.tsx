'use client'

import { Fragment } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { useHydrated } from '@/hooks/useHydrated'
import { useProducts } from '@/hooks/useProducts'
import { useTenantWords } from '@/hooks/useTenants'
import { useAuthStore } from '@/store/useAuthStore'

import { getNavGroups, SETTINGS_ITEM } from './navItems'

// สถานะ active ของเมนูใช้ชุดเดียวทั้ง 3 จุด (เมนูหลัก, หัวข้อตั้งค่า, เมนูย่อยตั้งค่า)
// accent-wash ไม่ได้ตั้ง --accent ไว้จึงตกไปใช้ค่า fallback = สีแบรนด์ (ดู globals.css)
const NAV_ACTIVE = 'accent-wash border-primary text-primary'
const NAV_IDLE = 'border-transparent hover:bg-base-200'
const NAV_LINK = 'gap-3 rounded-lg border-l-2 font-medium transition-colors'

export function SidebarNav() {
  const pathname = usePathname()
  const hydrated = useHydrated()
  const user = useAuthStore((state) => state.payload)
  const products = useProducts()
  const { tenantWord } = useTenantWords(undefined, hydrated && !!user)
  const SettingsIcon = SETTINGS_ITEM.icon

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  // ก่อน hydrate ยังไม่รู้สิทธิ์ (token อ่านจาก localStorage) — โชว์เฉพาะเมนูที่ทุกคน
  // เห็นได้ ไม่งั้น markup ฝั่ง server กับ client จะไม่ตรงกัน
  const navGroups = getNavGroups(products).map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.can || (hydrated && item.can(user)),
    ),
  }))
  const settingsChildren = (SETTINGS_ITEM.children ?? []).filter(
    (child) =>
      (!child.can || (hydrated && child.can(user))) &&
      (!child.product || products.includes(child.product)),
  )

  return (
    <ul className="menu w-full gap-1 px-3 py-2 text-lg">
      {navGroups.map((group) => (
        <Fragment key={group.title}>
          <li className="menu-title text-sm tracking-wide uppercase">
            {group.title}
          </li>
          {group.items.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`${NAV_LINK} ${isActive(item.href) ? NAV_ACTIVE : NAV_IDLE}`}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </Fragment>
      ))}

      <div className="divider my-1" />

      <li>
        <details open={isActive(SETTINGS_ITEM.href)}>
          <summary
            className={`${NAV_LINK} ${isActive(SETTINGS_ITEM.href) ? NAV_ACTIVE : NAV_IDLE}`}
          >
            <SettingsIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">{SETTINGS_ITEM.label}</span>
          </summary>
          <ul className="text-base">
            {settingsChildren.map((child) => {
              const ChildIcon = child.icon
              return (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    className={`${NAV_LINK} ${pathname === child.href ? NAV_ACTIVE : NAV_IDLE}`}
                    aria-current={pathname === child.href ? 'page' : undefined}
                  >
                    <ChildIcon
                      className="h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    {child.word && hydrated ? tenantWord : child.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </details>
      </li>
    </ul>
  )
}
