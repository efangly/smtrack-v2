import { Badge } from '@/components/ui/Badge'
import { PRODUCT_IDS, PRODUCT_LABELS } from '@/lib/products'

/** ระบบที่ tenant เปิดใช้ — ไม่มีเลย = ผู้ใช้ของ tenant เข้าอะไรไม่ได้ จึงต้องเห็นชัด */
export function TenantProductBadges({ products }: { products?: string[] }) {
  if (!products) return <>-</>
  if (products.length === 0) return <Badge tone="warning">ยังไม่เปิดระบบ</Badge>
  return (
    <span className="flex flex-wrap gap-1">
      {PRODUCT_IDS.filter((id) => products.includes(id)).map((id) => (
        <Badge key={id} tone="neutral">
          {PRODUCT_LABELS[id]}
        </Badge>
      ))}
    </span>
  )
}
