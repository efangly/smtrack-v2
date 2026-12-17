import Image from 'next/image'

/** โลโก้แอป — ตกแต่งอย่างเดียว ต้องมีชื่อแอปเป็นข้อความอยู่ใกล้ ๆ */
export function AppLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <Image
      src="/images/meta/apple-touch-icon-180x180.png"
      alt=""
      width={180}
      height={180}
      className={`shrink-0 rounded-xl ${className}`}
    />
  )
}
