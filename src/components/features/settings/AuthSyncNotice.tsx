/**
 * ก่อน cutover ข้อมูล auth ยัง sync ทางเดียวจากระบบเดิม การแก้ไขที่นี่จึงถูกทับได้
 * เปิดด้วย `NEXT_PUBLIC_AUTH_SYNC_ACTIVE=true`
 */
export function AuthSyncNotice() {
  if (process.env.NEXT_PUBLIC_AUTH_SYNC_ACTIVE !== 'true') return null

  return (
    <div role="status" className="alert alert-warning text-sm">
      <span>
        ระบบยัง sync ข้อมูลจากระบบเดิมอยู่ การเพิ่ม แก้ไข
        หรือลบที่นี่อาจถูกเขียนทับ
      </span>
    </div>
  )
}
