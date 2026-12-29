/** เลขเวอร์ชันแอปที่ท้าย sidebar */
export function ConnectionStatus() {
  return (
    <span className="text-xs text-base-content/40">
      v{process.env.NEXT_PUBLIC_APP_VERSION}
    </span>
  )
}
