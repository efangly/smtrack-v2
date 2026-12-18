import Link from 'next/link'

import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { AppLogo } from '@/components/ui/AppLogo'

/**
 * หน้า public (ไม่ต้อง login) — mobile app ลิงก์มาที่นี่
 * ห้ามอ่าน token/store ของ auth ใน layout นี้ และต้องอยู่ใน PUBLIC_PATHS ของ `src/proxy.ts`
 */
export default function LegalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3">
          <AppLogo className="h-9 w-9" />
          <span className="font-semibold">SMtrack</span>
          <nav
            aria-label="ความเป็นส่วนตัวและข้อกำหนด"
            className="ml-auto flex items-center gap-1 text-sm"
          >
            <Link href="/privacy-policy" className="btn btn-ghost btn-sm">
              นโยบายความเป็นส่วนตัว
            </Link>
            <Link href="/terms-conditions" className="btn btn-ghost btn-sm">
              ข้อกำหนดในการให้บริการ
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 p-4 md:py-8">
        {children}
      </main>

      <footer className="p-4 text-center text-xs text-base-content/50">
        Copyright © 2026 - Siamatic Co. Ltd
      </footer>
    </div>
  )
}
