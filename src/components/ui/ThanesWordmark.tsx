/** แบนเนอร์ THANES — ใช้ SVG เป็น mask เพื่อให้สีตาม text color ของตัวครอบ
    (ดู .thanes-wordmark ใน globals.css) */
export function ThanesWordmark({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="THANES"
      className={`thanes-wordmark block ${className}`}
    />
  )
}
