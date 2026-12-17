// dashboard แสดงหลายระบบ (wiki `client-guides/multi-product.md`) แต่ละระบบมี id,
// envelope และ realtime ของตัวเอง — ที่นี่มีเฉพาะส่วนกลางที่ทุกระบบใช้ร่วมกัน

export const PRODUCT_IDS = ['smtrack', 'legacy', 'tlog'] as const
export type ProductId = (typeof PRODUCT_IDS)[number]

export const PRODUCT_LABELS: Record<ProductId, string> = {
  smtrack: 'SMtrack',
  legacy: 'SMtrack รุ่นเดิม',
  tlog: 'tlog',
}

/** ชนิดกลางของหน้ารายการรวม — แต่ละระบบแปลงข้อมูลของตัวเองมาเป็นรูปนี้ */
export interface DeviceSummary {
  /** `${product}:${id}` — `sn` ของ legacy กับ tlog อยู่คนละ namespace */
  key: string
  product: ProductId
  id: string
  name: string
  tenantId: string
  departmentId: string
  /** °C */
  currentTemp: number | null
  /** เวลาของข้อมูลล่าสุด ไม่ใช่เวลาที่ fetch */
  lastSeenAt: Date | null
  connectivity: 'live' | 'stale' | 'lost' | 'unknown'
  alarm: 'none' | 'active' | 'unknown'
}

export function deviceKey(product: ProductId, id: string): string {
  return `${product}:${id}`
}

/** ค่าเช่น `smtrack,tlog` — ไม่ได้ตั้งหรือไม่มีชื่อที่รู้จักเลย = เปิดแค่ smtrack */
export function parseEnabledProducts(value: string | undefined): ProductId[] {
  const names = (value ?? '').split(',').map((name) => name.trim())
  const enabled = PRODUCT_IDS.filter((id) => names.includes(id))
  return enabled.length > 0 ? enabled : ['smtrack']
}

// ต้องอ้าง process.env แบบเต็มชื่อ Next ถึงจะ inline ค่าเข้า bundle ตอน build
export const ENABLED_PRODUCTS = parseEnabledProducts(
  process.env.NEXT_PUBLIC_ENABLED_PRODUCTS,
)

export function isProductEnabled(product: ProductId): boolean {
  return ENABLED_PRODUCTS.includes(product)
}

/**
 * ระบบที่ผู้ใช้เข้าได้ = ที่ deployment เปิด ∩ claim `products` ของ tenant
 * ไม่มี claim (auth รุ่นเก่า) = ดูแค่ deployment — backend ของแต่ละระบบเป็นด่านจริง
 */
export function availableProducts(
  user: { products?: string[] } | null | undefined,
  enabled: ProductId[] = ENABLED_PRODUCTS,
): ProductId[] {
  const granted = user?.products
  return granted ? enabled.filter((id) => granted.includes(id)) : enabled
}

/** tenant ที่เปิดใช้ระบบนี้ — `keepId` คงตัวที่เลือกอยู่แล้วไว้แม้ถูกปิดไปภายหลัง */
export function tenantsWithProduct<
  T extends { id: string; products?: string[] },
>(tenants: T[], product: ProductId, keepId?: string | null): T[] {
  return tenants.filter(
    (tenant) =>
      !tenant.products ||
      tenant.products.includes(product) ||
      tenant.id === keepId,
  )
}

export function legacyDevicePath(sn: string): string {
  return `/legacy/devices/${encodeURIComponent(sn)}`
}

export function tlogDevicePath(sn: string): string {
  return `/tlog/devices/${encodeURIComponent(sn)}`
}

export function tlogTripPath(sn: string, tripId: string): string {
  return `${tlogDevicePath(sn)}/trips/${encodeURIComponent(tripId)}`
}

export function smtrackDevicePath(staticName: string): string {
  return `/smtrack/devices/${encodeURIComponent(staticName)}`
}
