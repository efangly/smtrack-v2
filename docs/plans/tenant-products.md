# แผน: กำหนดว่าแต่ละ tenant ใช้ product ไหนได้บ้าง

## Context

บาง tenant ใช้ครบ 3 product (`smtrack`, `legacy`, `tlog`) บางที่ใช้แค่ 1–2 แต่ตอนนี้ทุกคนเห็นเมนูครบทุกระบบ เพราะ auth ไม่มีข้อมูลนี้ (ระบุไว้ใน `docs/plans/multi-product.md` หัวข้อข้อสมมติ) `NEXT_PUBLIC_ENABLED_PRODUCTS` เป็นค่าตอน build ของทั้ง deployment จึงแยกราย tenant ไม่ได้

**ข้อสรุป: ทำตั้งแต่ระดับ auth** เก็บที่ tenant และใส่ claim `products` ใน token ส่วน frontend แค่อ่าน claim มาแสดง เหตุผล:

- wiki กำหนดว่า client decode token เพื่อแสดงผลเท่านั้น การตรวจสิทธิ์จริงอยู่ที่ server ถ้าทำแค่ frontend จึงกันไม่ได้จริง
- ทุก service ใช้ token เดียวกัน และ refresh สร้าง claim ใหม่จาก DB จึงแก้สิทธิ์แล้วมีผลภายใน ~15 นาที
- mobile ใช้ claim เดียวกันได้ ไม่ต้องทำ logic ซ้ำ

ที่ตกลงแล้ว: กำหนดระดับ tenant (ไม่แยกรายคน) และ backend ต้องกันด้วย

### `tenant_id` / `department_id` ที่มีอยู่แล้วทั้ง 3 product

| ชั้น | ตอบคำถาม | มาจาก |
|---|---|---|
| `products` (ใหม่) | เข้าระบบนี้ได้ไหม | claim |
| `tenantId` + `departmentIds` (เดิม ไม่แก้) | เห็นอุปกรณ์ตัวไหนในระบบนั้น | claim เทียบกับ id บนอุปกรณ์ (legacy ใช้ชื่อ `hospital`/`ward`) |

id บนอุปกรณ์ใช้ **ตั้งค่าเริ่มต้น** ได้ (tenant มีอุปกรณ์ในระบบไหน = เปิดระบบนั้น) แต่ไม่ใช้แทนสิทธิ์ เพราะ tenant ที่เพิ่งซื้อยังไม่มีอุปกรณ์ และ ADMIN ต้องเข้าไปลงทะเบียนเครื่องแรกได้

## สัญญาของ claim

```ts
products: ('smtrack' | 'legacy' | 'tlog')[]
```

- auth คำนวณค่าที่ใช้ได้จริงให้เลย: tier SUPER/SERVICE ได้ครบทุก product, tier อื่นได้ตาม tenant ปลายทางจึงไม่ต้องมีข้อยกเว้นตาม role
- `[]` = เข้าไม่ได้สักระบบ
- มี claim แต่ไม่มี product นั้น → **403**
- ไม่มี claim เลย (token เก่า) → **401** ให้ client refresh เอา token ใหม่
- ห้ามตอบ 401 ในกรณีแรก เพราะจะเกิด refresh แล้ว logout โดยไม่จำเป็น

## 1. auth (`../auth`)

- Migration `00005_tenant_products.sql`: ตาราง `tenant_products (tenant_id FK ON DELETE CASCADE, product CHECK, enabled_at, enabled_by, PK(tenant_id, product))` แยกตารางเพื่อไม่ให้ `sync-legacy` ที่เขียนทับ `tenants` มากระทบ
- Domain: type `Product`, `AllProducts`, `Tenant.Products`, `Actor.Products` (`internal/core/domain/`)
- Token: เติมค่าใน `actorFor` (`auth_service.go`) แล้วเพิ่มใน `sign`/`VerifyAccess` (`security/jwt.go`) และ `LoginResult` ต้องเติมแม้ role ไม่อยู่ใน catalogue ซึ่ง `actorFor` return ก่อน
- API: `GET /auth/tenant` คืน `products`; เพิ่ม `PUT /auth/tenant/:id/products` body `{ products: [] }` แทนที่ทั้งชุด เฉพาะ SUPER/SERVICE ทำตามแบบ `UpdateLabels`/`SaveLabels` พร้อม invalidate cache และ audit (ADMIN แก้ไม่ได้ เพราะเท่ากับเปิดบริการให้ตัวเอง)
- เพิ่ม Preload ใน `withTenantRelations` และใน query ของ user ที่โหลด tenant
- ADR 0008, `GLOSSARY.md` (product `legacy` เป็นคนละอย่างกับ flag `tenants.legacy`), golden test

## 2. ตั้งค่าเริ่มต้นจากข้อมูลจริง

SQL + runbook ใน `auth/docs/ops/` รันซ้ำได้:
1. ดึง distinct tenant จาก 3 DB: `/log` `tenant_id`, legacy `hospital`, foam `tenant_id` (ไม่นับที่ soft delete)
2. insert เข้า `tenant_products` เฉพาะ tenant ที่มีใน auth ด้วย `ON CONFLICT DO NOTHING`
3. ออกรายงาน tenant ที่ไม่มี product เลย และ id ที่หาไม่เจอใน auth ให้คนตรวจ

รันซ้ำอีกครั้งก่อน cutover เพราะ `sync-legacy` ยังเพิ่ม tenant ใหม่เข้ามาโดยไม่มี product

## 3. Backend ทั้ง 3 ตัว

| repo | product | จุดที่แก้ |
|---|---|---|
| `backend` | `smtrack` | `src/common/strategies/jwt.strategy.ts` (ครอบทั้ง REST และ SSE) |
| `legacy_backend` | `legacy` | `src/common/strategies/jwt.strategy.ts` |
| `foam` | `tlog` | `internal/adapter/out/auth/jwt.go` และ `auth()` ใน `internal/adapter/in/http/server.go` ซึ่งตอนนี้แปลงทุก error เป็น 401 ต้องปล่อย `ErrForbidden` ผ่าน |

- scope เดิม (`scopeFromClaims`, `deviceScope`, `Principal`) ไม่แก้
- token ของอุปกรณ์, MQTT และ partner API ไม่ตรวจ product: ปิด product แล้วข้อมูลยังเก็บต่อ เปิดกลับมาข้อมูลไม่หาย

## 4. Dashboard (repo นี้)

commit งาน label ที่ค้างอยู่ก่อน เพราะแก้ไฟล์ tenant ชุดเดียวกัน

**อ่านสิทธิ์**
- `src/types/auth.ts`: `products?: string[]` ใน payload และ `LoginResult`
- `src/lib/products/index.ts`: `availableProducts(user)` = `ENABLED_PRODUCTS` ∩ claim (ไม่มี claim = ใช้ env อย่างเดียว เพื่อ deploy ก่อน auth ได้) โดย env ยังเป็นสวิตช์ของ deployment
- `src/hooks/useProducts.ts`: ใช้ร่วมกับ `useHydrated()` ก่อน hydrate คืนค่าว่าง กันเมนูกะพริบ

**ใช้แทน `ENABLED_PRODUCTS` / `isProductEnabled` ฝั่ง client**
- `SidebarNav`, `useOverviewDevices`, `MultiProductOverview`, `TlogStreamProvider`
- `(main)/page.tsx`: ย้ายการเลือกหน้าไป client component; มีแค่ smtrack = หน้าเดิม
- `RealtimeFeedProvider`, `NotificationBell`, `NotificationToastEmitter`, `useUnreadNotificationCount`: ไม่มี `smtrack` ต้องไม่เปิด SSE และไม่ยิง `/log` ไม่งั้นได้ 403 วนทุกหน้า
- เมนู `/settings/devices`, `/settings/firmware`, `/settings/backup` เป็นของ SMtrack เพิ่ม `product: 'smtrack'` ใน `NavItem`

**กันหน้า**
- `ProductGuard` (แบบเดียวกับ `SettingsGuard`) ครอบ layout ของ `legacy`, `tlog`, `smtrack` และหน้า `/notifications`, `/repairs`, `/warranty`, settings 3 หน้าข้างบน คง `notFound()` ตาม env ไว้
- ไม่มี product เลย: หน้าแรกแสดง "องค์กรยังไม่ได้เปิดใช้ระบบใด" แต่เข้าหน้าบัญชีได้

**หน้าจัดการ**
- `TenantProductsSection` ในโมดัลแก้ไข tenant (checkbox 3 ตัว แบบเดียวกับ `TenantLabelsSection`) ตอนเอาออกให้ยืนยันพร้อมบอกว่าผู้ใช้จะเข้าไม่ได้แต่ข้อมูลยังอยู่
- `TenantList` แสดง badge ของ product และเน้น tenant ที่ยังไม่มีเลย; `UserFormDialog` แสดง product ของ tenant ที่เลือกแบบอ่านอย่างเดียว
- `DeviceFormDialog` และ `LegacyDeviceFormDialog` ให้เลือกเฉพาะ tenant ที่เปิด product นั้น (คง tenant เดิมของอุปกรณ์ที่กำลังแก้) ชั้นนี้กันที่ UI เท่านั้น เพราะ token ของ SUPER/SERVICE ไม่บอก product ของ tenant ปลายทาง

## 5. Wiki (`../docs`)

`auth.md` (claim + กติกา 401/403), `api/auth-service.md`, `data-models.md`, `glossary.md`, `client-guides/{multi-product,tenant-admin,web,mobile}.md` และ `CLAUDE.md` ของ dashboard

## ลำดับ deploy

1. auth (เพิ่ม field อย่างเดียว ไม่กระทบใคร)
2. ตั้งค่าเริ่มต้น แล้วให้คนตรวจรายงาน
3. dashboard
4. backend ทีละตัว: `foam` → `backend` → `legacy_backend` **ห้ามทำก่อนข้อ 2** เพราะ tenant ที่ยังไม่มีค่าจะโดน 403

rollback: ถอย backend ก่อน auth เสมอ

## ข้อจำกัดที่รู้อยู่

- ปิด product แล้ว access token เดิมใช้ได้อีกไม่เกิน ~15 นาที และ SSE ที่เปิดค้างอยู่ได้จนกว่าจะต่อใหม่
- `foam` ให้ SUPER เห็นเฉพาะ tenant ใน token ทีมงานจึงยังลงทะเบียน tlog แทนลูกค้าไม่ได้ (`docs/issues/11-tlog-scope.md`) เป็นคนละเรื่องกับแผนนี้
- จำกัดรายคนในอนาคต: เพิ่มที่ auth แล้วตัด claim ให้แคบลง ระบบปลายทางไม่ต้องแก้

## การตรวจสอบ

- auth: `go vet ./... && gofmt -l . && go test ./...` ครอบคลุม claim ตอน login/refresh, SUPER ได้ครบ, ADMIN แก้ products ไม่ได้, role ที่ไม่รู้จัก และ integration test ว่า `sync-legacy` ไม่ลบค่า
- backend แต่ละตัว: test 3 กรณี (มี product = ผ่าน, ไม่มี = 403, ไม่มี claim = 401) และ token อุปกรณ์ยังส่ง log ได้
- dashboard: `npm run typecheck && npm run lint && npm test` พร้อม unit test ของ `availableProducts`; เพิ่ม e2e ใน `e2e/products.spec.ts` สำหรับ tenant ที่มี 1, 2, 3 และ 0 product โดยเช็คว่าไม่มี request ไป `/log` เมื่อมีแค่ `tlog`
- ทดสอบจริงบน test: สร้าง tenant ทดสอบที่มีแค่ `tlog` login เป็น ADMIN, ดูเมนู, เปิด URL `/smtrack/devices` ตรง, ยิง `/log/devices` ต้องได้ 403, เปิด `smtrack` เพิ่มแล้ว refresh ต้องเห็นเมนู

## สถานะ

deploy ครบทุก repo แล้วเมื่อ 2026-12-17 และตั้งค่าเริ่มต้นให้ 254 จาก 266 tenant ตามอุปกรณ์ที่มี (ผ่าน `PUT /auth/tenant/:id/products` ไม่ได้ใช้ SQL)

- 12 tenant ที่ไม่มีอุปกรณ์ยังเป็น `[]`
- tlog ตรวจได้เฉพาะ tenant ของบัญชีที่ใช้ตั้งค่า tenant อื่นที่ใช้ tlog ต้องเปิดเอง
- ยังไม่ได้ทดสอบ 403 บนของจริงด้วยบัญชีที่ไม่ใช่ SUPER
- `legacy_backend` ไม่มี Application ใน Argo CD ต้อง `kubectl apply -k smtrack-legacy-v2` เองหลัง CI ทุกครั้ง
