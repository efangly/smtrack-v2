import Link from 'next/link'

export const LEGAL_LINKS = [
  { href: '/privacy-policy', label: 'นโยบายความเป็นส่วนตัว' },
  { href: '/terms-conditions', label: 'ข้อกำหนดในการให้บริการ' },
] as const

/** ลิงก์ไปหน้า public ของนโยบาย/ข้อกำหนด — ใช้ที่หน้า login และตั้งค่า */
export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="นโยบายและข้อกำหนด" className={className}>
      <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        {LEGAL_LINKS.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="link link-hover">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
