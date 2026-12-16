# แผน: dashboard เดียวสำหรับ 3 ระบบ (SMtrack v2, legacy TMS, tlog)

## Context

wiki ที่ `v2/docs` ระบุ 3 product ที่ dashboard ต้องแสดง แต่ dashboard ตอนนี้รองรับแค่ `/log` ด้วยโมเดลเก่า (`hosId`/`wardId`)
งานคือย้ายไป auth v2 (`tenantId`/`departmentIds`) แล้วเพิ่ม legacy และ tlog

**ตัดสินใจแล้ว**
- ย้ายไป auth v2 เลย
- แก้ `legacy_backend` ให้รับ token v2
- หน้าภาพรวมรวม + เมนูแยกต่อระบบ
- legacy และ tlog ทำทั้ง "ดู + จัดการ"

## สิ่งที่ตรวจพบ (กระทบแผน)

ทดสอบที่ `https://api.siamatic.work` แบบไม่ login (GET/OPTIONS เท่านั้น):

| จุด | ผล |
|---|---|
| `/auth` | ใช้ได้ และน่าจะเป็น v2 (`/auth/hospital` = 404, `/auth/tenant` = 401) |
| `/log` | ใช้ได้ CORS ผ่าน |
| `/legacy` | **404 จาก nginx ทุก path** ยังไม่ได้ route |
| tlog | ไม่พบที่ `/tlog`, `/foam` และ foam ยังไม่มี CORS |

จากโค้ด:
1. `DeviceSchema` (`src/lib/api/devices.ts`) บังคับ `ward` แต่ `/log` v2 ส่ง `tenantId`/`departmentId` และไม่รับ token เก่า → ต้องย้าย auth กับข้อมูล device ต่อกัน
2. `legacy_backend/src/device/device.service.ts` (~บรรทัด 76–117): query `ward` **แทนที่เงื่อนไขสิทธิ์ทั้งหมด** ผู้ใช้ใส่ id โรงพยาบาลอื่นแล้วเห็นข้อมูลได้
3. `findCondition` ของ legacy (device, templog, mobile) กับ token v2: `hosId` เป็น `undefined` → ไม่กรอง และ role `USER` ตกไป `default` ที่เห็นทุกแห่ง
4. ก่อน cutover มี sync ทางเดียว เก่า → ใหม่ ทั้ง auth (ADR 0007) และ legacy (`data-sync.md`) **การแก้ข้อมูลผ่าน dashboard จะถูกทับหรือถูกลบ**
5. access token ของ v2 อายุ 15 นาที และ SUPER ใน tlog เห็นเฉพาะ tenant ตัวเอง

## ต้องมีก่อนเริ่ม (ฝั่งคุณ / infra)

| สิ่งที่ต้องการ | ใช้ใน |
|---|---|
| บัญชีทดสอบบน test API: SUPER, ADMIN, USER (ใส่ใน `.env.local` / env ของ e2e ไม่ commit) | Phase 1 |
| route `/legacy` บน test API + secret ที่ตรงกับ auth v2 | Phase 5–7 |
| route tlog (หรือรัน foam ในเครื่องด้วย `docker-compose` โดย `JWT_SECRET` ตรงกับ auth) | Phase 8–9 |
| กำหนดวัน cutover (ก่อนหน้านั้นปุ่มแก้ไขที่ชน sync ต้องปิด) | Phase 3, 7 |

## ภาพรวม phase (1 phase = 1 session)

| # | งาน | repo | พึ่ง |
|---|---|---|---|
| 0 | เตรียมงาน | dashboard | – |
| 1 | auth v2 + สิทธิ์ | dashboard | 0 |
| 2 | ข้อมูล `/log` เป็น v2 | dashboard | 1 |
| 3 | ตั้งค่า: tenant / department / user | dashboard | 2 |
| 4 | โครง multi-product | dashboard | 2 |
| 5 | legacy รับ token v2 + ปิดช่องโหว่ | legacy_backend | – |
| 6 | legacy: monitoring | dashboard | 4, 5 |
| 7 | legacy: จัดการ + backup | dashboard | 6 |
| 8 | tlog: proxy + monitoring | dashboard | 4 |
| 9 | tlog: จัดการ, config, OTA | dashboard | 8 |
| 10 | หน้าภาพรวมรวม + ปิดงาน | dashboard | 6, 8 |

5 ทำคู่ขนานได้ และ 8–9 ไม่ต้องรอ 5–7

### Phase 0: เตรียมงาน
- งาน font size ที่ค้างใน working tree ให้ commit แยกก่อน (ถามก่อน commit)
- สร้าง branch สำหรับงานนี้ และคัดลอกแผนไป `docs/plans/multi-product.md` ใน repo
- ชี้ `.env.local` ไป test API, อัปเดต `.env.example`
- อ่าน guide ใน `node_modules/next/dist/docs/` ตาม `AGENTS.md`
- รัน `typecheck`, `lint`, `test` เก็บเป็น baseline

### Phase 1: auth v2 + สิทธิ์
- `src/types/auth.ts`: claims และ `LoginResult` ใหม่ (`tier`, `tenantId`, `tenantKind`, `departmentIds`, `permissions`), role เป็น string (มี custom role)
- `src/lib/permissions.ts` + test: เมนูของ `/auth` ตัดสินด้วย `tier`, ของ `/log` ด้วยชื่อ `role` ตามตารางใน `docs/auth.md`
- `SettingsGuard`, `navItems.ts`, `SidebarNav`: ส่ง user object แทน role
- `src/lib/apiClient.ts`: ใช้ refresh แบบ single-flight เดิม, รองรับ error `{ error }`, status 202 (`RestoringError` + retry ใน `queryClient.ts`)
- logout เรียก `POST /auth/logout`
- หน้า "รอการอนุมัติ" สำหรับ GUEST / ไม่มี department
- SSE: ปิด-เปิดใหม่เมื่อ token refresh หรือสิทธิ์เปลี่ยน (`useSse.ts`)
- **ตรวจ:** login 3 role, ปล่อยเกิน 15 นาทีแล้วยังใช้ได้, เมนูตรงตามสิทธิ์

### Phase 2: ข้อมูล `/log` เป็น v2
- type/Zod: `Device` ใช้ `tenantId`, `departmentId`; ตรวจ schema อื่นใน `src/lib/api/` เทียบ `docs/data-models.md`
- เพิ่ม `src/lib/api/tenants.ts`, `departments.ts` (อ่าน) + hooks แล้ว join ชื่อฝั่ง client ใช้ `labels` แทนคำว่าโรงพยาบาล/วอร์ด
- `DeviceList`, `DeviceInfoCard`, `DeviceFormDialog`: filter และ select ด้วย department id, กรอง department ตาม tenant ในฟอร์ม
- ลบ `wardMatch.ts` (v2 เก็บ id จริงแล้ว) หลังยืนยันกับข้อมูลบน test
- ตัวนับแจ้งเตือน: SUPER/SERVICE ให้เรียก `unread-count` แทนค่าใน SSE
- **ตรวจ:** รายการ, รายละเอียด, กราฟ (รวมช่วงเก่าที่ได้ 202), แจ้งเตือนสด, ซ่อม, ประกัน, firmware, backup

### Phase 3: ตั้งค่า tenant / department / user
- แทน `hospitals.ts`, `wards.ts`, `users.ts` และ hooks ด้วย tenant/department ตาม `docs/api/auth-service.md`
- `/settings/hospitals` → `/settings/tenants` (`HospitalFormDialog`, `HospitalWardsSection`, `HospitalMap`, `useHospitalDeviceStats`)
- `UserFormDialog`: หลาย department, role จาก `GET /auth/role?kind=`, ตาม role ceiling
- `AccountCard`, `SidebarBrand`, เปลี่ยนรหัสผ่าน (`PATCH /auth/reset/:username`)
- แก้ test และ e2e ที่อ้าง hospital/ward
- ก่อน cutover: แสดง banner เตือน หรือปิดปุ่มแก้ผ่าน env flag (ข้อ 4)
- ถ้าเกิน 1 session ให้แบ่ง 3a (tenant/department) และ 3b (user/account/แผนที่)

### Phase 4: โครง multi-product
- `src/lib/products/`: `ProductId = 'smtrack' | 'legacy' | 'tlog'`, `DeviceSummary` (`key = product:id`) ตาม `docs/client-guides/multi-product.md`
- env flag เปิด/ปิดแต่ละ product (`NEXT_PUBLIC_ENABLED_PRODUCTS`) เพื่อ deploy ได้ก่อน backend พร้อม
- ย้าย route เป็น `/smtrack/devices/...`, redirect path เดิม
- sidebar แบ่งกลุ่มต่อระบบ, component แยกที่ `components/features/{smtrack,legacy,tlog}/` ส่วนที่ใช้ร่วมกันคงที่ `components/ui/`
- แต่ละ product มี API module ของตัวเอง ใช้ interceptor token/refresh ตัวเดียวกัน แต่แยกการแกะ envelope

### Phase 5: legacy_backend รับ token v2
- `jwt.strategy.ts`: อ่าน `tenantId`, `departmentIds`, `role` (id เดิมตรงกับ hospital/ward ตาม auth ADR 0003)
- `findCondition` 3 จุด: ปฏิเสธเป็นค่าเริ่มต้น; ADMIN → `hospital = tenantId`; ผู้ใช้ทั่วไป → `ward IN departmentIds`; scope ว่าง = ไม่เห็นอะไร
- แก้ query `ward` ให้ **AND** กับสิทธิ์ และแยก cache key ตาม scope
- ตรวจ scope ของ `device/:id`, `templog/:id`, `graph`
- ตัดสินเรื่อง secret: ถ้าแอปเก่ายังเรียกด้วย token v1 ต้องรับทั้งสอง secret
- เพิ่ม route `/legacy` บน test (ห้ามตั้ง `RABBITMQ_URL` ระหว่าง sync)
- **ตรวจ:** test ว่าแต่ละ role เห็นเฉพาะของตัวเอง รวมกรณีใส่ `ward` ของคนอื่น

### Phase 6: legacy monitoring
- `src/lib/api/legacy/` + env `NEXT_PUBLIC_LEGACY_API_BASE_URL`
- รายการ, รายละเอียด (`:id` = `sn`), กราฟ (`/legacy/graph?sn=&filter=`), ประวัติแจ้งเตือน
- ไม่มี SSE → refetch ตามรอบ; ไม่มีการแจ้งเตือนสด
- **เวลาเป็นเวลาไทยติดป้าย UTC** ทำ formatter แยกพร้อม unit test ห้ามใช้ตัวเดิม
- list ไม่มี `meta`: ยืนยันรูปแบบ response จริงบน test ก่อนทำ pagination

### Phase 7: legacy จัดการ + backup
- เพิ่ม/แก้/ลบ device (SUPER, SERVICE) พร้อมยืนยันก่อนลบ; ซ่อน `token`
- หน้า archive: months / export / restore (ใช้แนวทาง `components/features/backup/`)
- **ปิดการเขียนจนกว่าจะ cutover** (flag) เพราะ sync ทับและลบข้อมูล
- ห้ามกด export เดือนที่ตารางว่างแล้ว (เขียนไฟล์ว่างทับ ดู `archive-retention.md`)

### Phase 8: tlog proxy + monitoring
- `src/app/api/tlog/[...path]/route.ts`: ส่งต่อ `Authorization` และ stream body ไป `TLOG_API_BASE_URL` (env ฝั่ง server) แก้ปัญหา CORS; ยกเว้น `/api` ใน `src/proxy.ts`
- API + Zod แบบ snake_case, ไม่มี envelope, `limit`/`offset`
- หน้า: รายการ, รายละเอียด, trips, กราฟ trip (รวมหลายหน้า, ลดจุด, ข้าม `temp = null`), events
- SSE ด้วย fetch stream (ตั้ง header ได้) หนึ่ง connection ต่อแท็บ, reconnect ด้วย backoff
- สถานะใช้อายุ `last_seen_at` เทียบ `upload_period_s` **ไม่ใช้ `online`**; trip ที่วิ่งอยู่แสดงจาก `last_status`
- เกณฑ์ "ขาดการติดต่อ" ใน wiki ยังเป็นข้อเสนอ ต้องให้คุณยืนยัน

### Phase 9: tlog จัดการ
- ลงทะเบียน/แก้/ลบ device (role `SUPER`, `ADMIN`; เลือก department จาก auth)
- config: สร้างฟอร์มจาก `editable`, ล็อก `trip_locked`, ประวัติ rev; ไม่เก็บรหัส Wi-Fi
- firmware metadata + สั่ง OTA พร้อมความคืบหน้าจาก SSE
- ส่ง config/OTA ถึงอุปกรณ์จริง: ทดสอบกับเครื่องทดสอบเท่านั้น

#### สถานะ Phase 9
- ทำครบตามรายการ ตรวจกับ `foam` ในเครื่องและอุปกรณ์จำลองผ่าน MQTT เท่านั้น ยังไม่เคยเขียนบน test หรือส่งถึงอุปกรณ์จริง
- พบว่า config ที่ยังไม่ถึงอุปกรณ์ถูกคำสั่งใหม่ทับ (`docs/issues/15-tlog-config-overwritten.md`)

### Phase 10: ภาพรวมรวม + ปิดงาน
- `/`: จำนวนอุปกรณ์และผิดปกติต่อระบบ + รายการรวมที่ลิงก์ไปหน้าเฉพาะ; ระบบหนึ่งล่มต้องไม่ทำให้ทั้งหน้าพัง; ทุกค่าอุณหภูมิมีเวลาข้อมูลกำกับ
- รวมแจ้งเตือนฝั่ง client: `/log` + event `alarm` ของ tlog (มาหลัง trip จบ และไม่มีสถานะอ่านแล้ว) ส่วน legacy มีแค่ประวัติ
- อัปเดต `CLAUDE.md`, `README.md` และ wiki ที่ล้าสมัย, e2e ของ flow หลักทั้ง 3 ระบบ

#### สถานะ Phase 10
- หน้า `/` รวม 3 ระบบเมื่อเปิดมากกว่า SMtrack, แจ้งเตือนรวม, e2e 23 ผ่าน (legacy/tlog ใช้ข้อมูลจำลองใน browser)
- ตรวจกับข้อมูลจริงบน test เฉพาะ SMtrack และ tlog ส่วน legacy ยังไม่เคยแสดงข้อมูลจริง
- **ก่อนเปิด legacy ต้อง deploy `legacy_backend` ที่แก้แล้ว** เพราะหน้าภาพรวมดึงรายการอุปกรณ์ทุกหน้า
- งานที่เหลือทั้งหมดอยู่ใน `docs/issues/`

## การตรวจสอบทุก phase
- `npm run typecheck && npm run lint && npm test` (e2e เมื่อมี flow เปลี่ยน)
- เปิด `npm run dev` (port 3100) ลองกับ test API ในเบราว์เซอร์
- การเขียนข้อมูลบน test API ทำเฉพาะกับ record ทดสอบ และถามก่อนลบ
- ปล่อยจริงพร้อม cutover auth เท่านั้น dashboard รุ่นนี้ใช้กับ auth v1 (production ปัจจุบัน) ไม่ได้

## ข้อสมมติ (แย้งได้)
- ทุกผู้ใช้เห็นเมนูทั้ง 3 ระบบ (auth ยังไม่มีข้อมูลว่า tenant ใช้ product ไหน) ระบบที่ไม่มีอุปกรณ์แสดงหน้าว่าง
- ยังไม่ทำ partner API keys และ push notification

## สถานะ

- Phase 0 เสร็จ (ยกเว้น commit งาน font size ที่ค้าง)
- Phase 1 เขียนโค้ดและ unit test เสร็จ **ยังไม่ได้ทดสอบ login กับ test API** (ยังไม่มีบัญชีทดสอบ)
  - เพิ่มจากแผน: cookie/session ใช้อายุ refresh token (เดิมจะหลุดทุก 15 นาที); แจ้งซ่อม/ประกัน/backup เหลือ SUPER, SERVICE ตาม wiki
  - ต่างจากแผน: SSE เปิดใหม่เมื่อสิทธิ์เปลี่ยนหรือ token หมดอายุตอน reconnect ไม่ได้เปิดใหม่ทุกครั้งที่ refresh
- หน้ารายการ device ยังพังกับ `/log` v2 จนกว่าจะทำ Phase 2 และหน้าตั้งค่า ผู้ใช้/โรงพยาบาล กับเปลี่ยนรหัสผ่าน จนกว่าจะทำ Phase 3


### อัปเดต 2026-12-11: ตรวจกับ test API ด้วยบัญชี SUPER

- บัญชีอยู่ใน `.env.local` (`E2E_USERNAME` / `E2E_PASSWORD`) ส่วน spec อ่าน `E2E_ADMIN_USERNAME` / `E2E_ADMIN_PASSWORD` ต้อง map ตอนรัน
- login, refresh, `GET /auth/user/:id`, `/auth/tenant`, `/auth/department`, `/log/devices` ตอบ 200
- e2e `auth.setup`, `login`, `sidebar` ผ่าน 5/5 (แก้เทสเก่าที่อ้าง `menu-active` และเมนู "ตั้งค่า" แบบลิงก์, sidebar ใส่ `aria-current`)
- `/legacy` ใช้ได้แล้วและรับ token v2: `/legacy/device` คืน `{ total, devices }`, `/legacy/device/devices/list`, `/legacy/templog/dashboard/count`, `/legacy/backup/months` ตอบ 200
- **`POST /auth/logout` ตอบ 500** และ refresh token เดิมยังใช้ได้หลัง logout (ฝั่ง server)
- ยังไม่ได้ตรวจ: บัญชี ADMIN / USER, ใช้งานต่อเนื่องเกิน 15 นาที, e2e `settings` / `devices` (รอ Phase 2–3)

### พักงาน 2026-12-11 (Phase 2) — DB และ cache ของ test server ล่ม

**โค้ด Phase 2 เขียนแล้ว ยังไม่ commit** (typecheck ผ่าน, lint เหลือ warning เดิม 1, jest 140/140)

- `Device` ใช้ `tenantId` / `departmentId`, เพิ่ม `tenants.ts` + `useTenants`, ลบ `wardMatch`
- ฟอร์มอุปกรณ์: เลือก tenant/department, เพิ่มช่อง `staticName`, แก้ให้ update ส่ง serial (เดิมส่ง id)
- SUPER/SERVICE ดึง `unread-count` ใหม่แทนค่าจาก SSE
- ไม่ได้ทำ `departments.ts` เพราะ `GET /auth/tenant` ส่ง departments มาแล้ว (ค่อยเพิ่มใน Phase 3)

**ตรวจกับข้อมูลจริงแล้ว:** รายการ 225/225 และการ์ดรายละเอียดแสดงชื่อ วอร์ด/โรงพยาบาล ถูกต้อง

**ยังไม่ได้ตรวจ (ทำเมื่อ server กลับมา):** ตัวกรอง tenant/department ในเบราว์เซอร์, ฟอร์มอุปกรณ์, กราฟ (รวม 202), แจ้งเตือนสด, ซ่อม, ประกัน, firmware, backup, สร้าง/แก้อุปกรณ์ทดสอบ

**ข้อสังเกต**
- ก่อนล่ม `/log/devices` ใช้ 7–12 วินาทีแม้ `limit=1` สงสัย Redis
- e2e `backup`, `dashboard`, `notifications` อ้างหัวข้อที่ไม่มีในหน้าแล้ว ส่วน `repairs`, `warranty` login ซ้ำทั้งที่ login อยู่แล้ว (ยังไม่ได้แก้)
- `NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL` ไม่ได้ตั้งใน `.env.local` รูปตำแหน่งติดตั้ง (`positionPic` เป็น object key) จึงน่าจะไม่ขึ้น

### ตรวจ Phase 2 ต่อ (2026-12-13)

ผ่าน: ตัวกรอง tenant/department (จำนวนตรงกับข้อมูล), กราฟ 1 วัน, ฟอร์มแก้/เพิ่ม (ดักคำสั่งเขียนไว้ ตรวจเฉพาะ path และ field ที่ส่ง), การแจ้งเตือน, ซ่อม, ประกัน, firmware, backup

ยังไม่ได้ตรวจ: การเขียนจริงไปที่ server, 202 จากช่วงเก่า (เครื่องที่ลองไม่มีข้อมูลและ server ไม่ตอบ 202), แจ้งเตือนสดที่เข้ามาใหม่

### Phase 3a: tenant / department (2026-12-13)

`/settings/hospitals` → `/settings/tenants` (path เดิม redirect), ใช้ `/auth/tenant` และ `/auth/department`
คำเตือนก่อน cutover เปิดด้วย `NEXT_PUBLIC_AUTH_SYNC_ACTIVE=true`

ตรวจกับข้อมูลจริง: รายการ 265 แห่ง, แผนที่, ฟอร์มแก้/เพิ่ม (ดักคำสั่งเขียนไว้ ยังไม่เคยเขียนจริง)

ยังไม่ทำ: แก้ `labels` ของ tenant, restore, ตั้ง `hidden`

### Phase 3b: ผู้ใช้ / บัญชีของฉัน (2026-12-13)

`UserList`, `UserFormDialog`, เปลี่ยนรหัสผ่าน ใช้ auth v2 แล้ว ลบ `wards.ts`, `useWards`, `useUser`, `register()`
(`AccountCard`, `SidebarBrand` เป็น v2 อยู่แล้วตั้งแต่ Phase 1)

- หลาย department, role จาก `GET /auth/role?kind=`, ปุ่มและตัวเลือกตาม role ceiling
- reset ใช้ username; คนที่ไม่ใช่ SUPER ต้องกรอกรหัสเดิมของบัญชีเป้าหมาย; เปลี่ยนรหัสตัวเองแล้วพาไป login ใหม่
- บัญชีตัวเองในรายการ: แก้ role / tenant / สถานะ ไม่ได้, ไม่มีปุ่มลบและ reset

ตรวจกับข้อมูลจริง (บัญชี SUPER): รายการ 1100 บัญชี, ฟอร์มแก้/เพิ่ม, หน้าบัญชี, เปลี่ยนรหัส (ดักคำสั่งเขียนไว้ ยังไม่เคยเขียนจริง)
e2e `settings`, `sidebar`: แก้ spec ที่ login ซ้ำและอ้าง `<h1>ตั้งค่า</h1>` ที่ไม่มีแล้ว

ยังไม่ได้ตรวจ: บัญชี ADMIN / SERVICE จริง, การอัปโหลดรูปจริง, restore ผู้ใช้ (ไม่ได้ทำ UI)

### Phase 4: โครง multi-product (2026-12-13)

- `src/lib/products/`, `NEXT_PUBLIC_ENABLED_PRODUCTS`, sidebar แบ่งกลุ่มต่อระบบ
- `/devices` → `/smtrack/devices` (path เดิม redirect)
- component ของ SMtrack ย้ายไป `components/features/smtrack/` (`auth`, `settings` ใช้ร่วมกันอยู่ที่เดิม)
- `createApiClient` รับตัวแกะ envelope ของแต่ละระบบ; API module เดิมของ SMtrack อยู่ `src/lib/api/` ที่เดิม ระบบใหม่เพิ่มเป็นโฟลเดอร์ย่อย
- `/notifications`, `/repairs`, `/warranty` ยังอยู่ที่ root
- Dockerfile เพิ่ม build arg `NEXT_PUBLIC_AUTH_SYNC_ACTIVE` (ตกจาก 3a) และ `NEXT_PUBLIC_ENABLED_PRODUCTS`


### Phase 5: legacy_backend รับ token v2 (2026-12-13)

อยู่ใน repo `legacy_backend` branch `modernize` — ดู `src/common/scope.ts` และ README

- รับเฉพาะ access token ของ auth v2 (ตกลงว่าปิด v1 หลังเปิด v2) token v1 และ refresh token ได้ 401 → **deploy พร้อม cutover**
- scope ใช้กับ device, templog, mobile, graph; `ward` จาก client AND กับสิทธิ์; นอกสิทธิ์ตอบ 404
- เกินแผน: `mobile/:ward`, `mobile?device=`, `graph/:date`, `dashboard/count` เดิมไม่ตรวจสิทธิ์ จึงปิดด้วย
- ตรวจกับ stack ในเครื่อง (Docker) ครบทุก role, **ยังไม่ได้ deploy ขึ้น test**
- ข้อมูลบน test: id hospital/ward ตรงกับ tenant/department ครบ 474 เครื่อง แต่มี 2 เครื่องที่วอร์ดอยู่คนละ tenant กับโรงพยาบาลของเครื่อง

ค้าง: `GET /legacy/device` ยังส่ง `token` ของอุปกรณ์ให้ทุกคนที่เห็นเครื่องนั้น, `docker compose up` ทั้งชุดพังเพราะ image MinIO ดึงจาก Docker Hub ไม่ได้

### สถานะ Phase 6 (2026-12-13)

ทำแล้ว: `/legacy/devices`, `/legacy/devices/:sn`, `/legacy/notifications`, กราฟ + ตาราง, formatter เวลาแยก, env `NEXT_PUBLIC_LEGACY_API_BASE_URL`
ตรวจกับ `legacy_backend` ในเครื่อง (Docker + ข้อมูลจำลอง) — **ยังไม่ได้ตรวจกับข้อมูลจริงบน test**

**ต้อง deploy `legacy_backend` ก่อนเปิดใช้:** `GET /legacy/device` เดิมใช้ `log: { take: 1 }` แบบ nested
SQL ที่ Prisma สร้างไม่มี `LIMIT` จึงดึง log ปกติทั้งหมดของทุกเครื่องในหน้ามาตัดในหน่วยความจำ
บน test ได้ 502/503 หลังเรียก endpoint นี้ น่าจะเป็นสาเหตุเดียวกัน (ยังไม่ได้ดู log ของ pod)
แก้แล้วใน `legacy_backend` (ถามทีละเครื่องด้วย `findFirst`) — ยังไม่ deploy
วัดในเครื่อง 50 เครื่อง 800,000 แถว: หน่วยความจำสูงสุด ~862 → ~229 MiB, 3.2 → 0.37 วินาที, response เหมือนเดิม

### สถานะ Phase 7 (2026-12-13)

ทำแล้ว: เพิ่ม/แก้/ลบอุปกรณ์บน `/legacy/devices` (SUPER, SERVICE), หน้า `/legacy/backup`, สวิตช์ `NEXT_PUBLIC_LEGACY_WRITES_ENABLED` (ปิดเป็นค่าเริ่มต้น)
ตรวจการเขียนจริงกับ `legacy_backend` ในเครื่อง (ใช้ RustFS แทน MinIO): สร้าง แก้ ลบ export restore ลบ restore — **ยังไม่ได้ตรวจบน test**

แก้ใน `legacy_backend` เพิ่ม: `POST /device` คิด `seq` จากแถวที่ `createdAt` ล่าสุด ทำให้ชน unique (409) ได้ เปลี่ยนเป็นใช้ `seq` มากที่สุด

ค้าง:
- `token` ของอุปกรณ์ยังถูกส่งมาถึงเบราว์เซอร์ (UI แค่ไม่เก็บไม่แสดง) ต้องตัดที่ server
- dashboard ไม่แสดง token จึง **ยังไม่มีทางเอา token ไปใส่อุปกรณ์ที่สร้างใหม่** ต้องตัดสินใจว่าจะ provision ทางไหน
- `POST /legacy/backup/exports/:month` กันเฉพาะตารางว่างสนิท เรียกตรง ๆ กับเดือนที่เหลือบางส่วนยังเขียนทับไฟล์เต็มได้

### สถานะ Phase 8 (2026-12-13)

ทำแล้ว: proxy `/api/tlog`, `/tlog/devices`, `/tlog/devices/:sn` (status, trips, events), กราฟ/ตาราง trip, SSE
ตรวจกับ test (`/tlog`, อุปกรณ์ `TEST-MCOLD-002`, อ่านอย่างเดียว) และตรวจข้อมูลสด + reconnect กับ `foam` ในเครื่องด้วย status จำลอง
ยังไม่ได้ตรวจ: `alarm` ผ่าน stream, อุปกรณ์จริง, บัญชีที่ไม่ใช่ SUPER
ต่างจากแผน: trip อยู่ใต้ `/tlog/devices/:sn/trips/:tripId`; ระหว่าง trip แสดงค่าจาก `last_status` ไม่ได้สะสมจุดเป็นกราฟ
env ตอนรัน: `TLOG_API_BASE_URL` (test: `https://api.siamatic.work/tlog`)

เปิด tlog บน production (2026-12-16): ค่าเริ่มต้นของ CI เป็น `NEXT_PUBLIC_ENABLED_PRODUCTS=smtrack,legacy,tlog` — ต้องตั้ง `TLOG_API_BASE_URL=https://api.siamatic.work/tlog` ใน manifest ของ dashboard ที่ `thanes-configs` ด้วย และอัปเดต repo variable บน GitHub (`scripts/setup-github-actions.sh`) ไม่งั้นค่าเดิมบน GitHub ทับค่าเริ่มต้น
infra: TLS ของ broker ต่ออายุอัตโนมัติ, ปิดพอร์ต 1883 หลังเปิดใช้งาน

ปัญหาค้างทั้งหมดอยู่ที่ [`docs/issues/`](../issues/README.md)
