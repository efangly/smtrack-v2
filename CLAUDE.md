## ภาพรวมโปรเจกต์

- **ชื่อโปรเจกต์**: smtrack-v2
- **คำอธิบาย**: ระบบนี้เกี่ยวกับ iot telemetry monitoring system
- **Framework**: Next.js 16 (App Router)
- **ภาษา**: TypeScript
- **Package manager**: npm

## Tech Stack

| ส่วนประกอบ       | เทคโนโลยี                |
| ---------------- | ------------------------ |
| Framework        | Next.js 16 (App Router)  |
| ภาษา             | TypeScript               |
| Styling          | Tailwind CSS 4           |
| UI Components    | DaisyUI                  |
| State Management | Zustand + TanStack Query |
| Form             | <React Hook Form + Zod>  |
| Fetching/API     | axios + TanStack Query   |
| Database/Backend | REST API ภายนอก          |
| Auth             | Auth.js                  |
| Testing          | Jest + Playwright        |
| Lint/Format      | ESLint + Prettier        |

## โครงสร้างโฟลเดอร์

```
.
├── src/
│   ├── app/                # App Router pages & layouts
│   │   ├── (auth)/         # route group สำหรับหน้า auth
│   │   ├── (main)/         # route group สำหรับหน้าหลัก
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css     # global styles (ไม่มีโฟลเดอร์ styles/ แยกต่างหาก)
│   ├── components/
│   │   ├── ui/              # base UI components (button, input, ฯลฯ)
│   │   └── features/        # component เฉพาะ feature (แยกตามระบบ: smtrack/, legacy/, tlog/)
│   ├── lib/                 # utility functions, API clients
│   ├── hooks/                # custom React hooks
│   ├── store/                # Zustand stores (auth, theme, notification feed/sound)
│   ├── types/                 # TypeScript types/interfaces
│   └── proxy.ts               # middleware-level auth guard (เช็ค token cookie)
├── public/                 # static assets
└── CLAUDE.md
```

## คำสั่งที่ใช้บ่อย

```bash
# ติดตั้ง dependencies
npm install

# รัน dev server
npm run dev

# build production
npm run build

# start production server
npm start

# lint
npm run lint

# format
npm format

# type check
npm typecheck

# test
npm test
```

> แก้คำสั่งด้านบนให้ตรงกับ package manager และ scripts ที่ตั้งไว้ใน `package.json` จริง

## แนวทางการเขียนโค้ด (Coding Conventions)

- ใช้ **TypeScript strict mode** เสมอ ห้ามใช้ `any` ถ้าไม่จำเป็นจริงๆ
- ใช้ **Server Components** เป็นค่าเริ่มต้น เพิ่ม `"use client"` เฉพาะ component ที่ต้องใช้ interactivity/state/browser API เท่านั้น
- ตั้งชื่อไฟล์ component เป็น `PascalCase.tsx` และไฟล์ util/hook เป็น `camelCase.ts`
- ใช้ named export สำหรับ component ทั่วไป ยกเว้น `page.tsx`, `layout.tsx` ที่ Next.js กำหนดให้ต้องเป็น default export
- จัดกลุ่ม import ตามลำดับ: external packages → internal alias (`@/...`) → relative imports
- ใช้ path alias `@/*` แทนการ import แบบ relative ลึกๆ (`../../../`)
- Component ควรมีขนาดเล็ก แยกความรับผิดชอบชัดเจน (single responsibility)
- ใช้ Zod สำหรับ validate ข้อมูล input/form/API response
- จัดการ error ด้วย `error.tsx` และ `not-found.tsx` ตามแนวทางของ App Router
- ใส่ `loading.tsx` หรือ `<Suspense>` สำหรับ route/section ที่โหลดข้อมูลแบบ async

## Styling

- ใช้ <Tailwind CSS> เป็นหลัก หลีกเลี่ยง inline style ยกเว้นกรณีจำเป็น
- ยึดตาม design tokens ที่กำหนดไว้ใน `tailwind.config.ts` (สี, spacing, font)
- Component UI พื้นฐานอยู่ใน `components/ui/` ห้ามสร้างซ้ำถ้ามีอยู่แล้ว
- รองรับ responsive design ด้วย mobile-first approach

## การจัดการ State และ Data Fetching

- ข้อมูลที่ fetch ได้ตั้งแต่ server ให้ fetch ใน Server Component โดยตรง ไม่ต้องผ่าน client state
- ใช้ <TanStack Query> สำหรับ client-side data fetching ที่ต้อง revalidate/cache
- Global state (เช่น auth session, theme) ใช้ <Zustand/Context> เท่าที่จำเป็น หลีกเลี่ยง global state ที่ไม่จำเป็น

## Testing

- เขียน unit test สำหรับ utility functions และ hooks
- เขียน component test ด้วย React Testing Library สำหรับ component ที่มี logic ซับซ้อน
- เขียน e2e test ด้วย Playwright สำหรับ user flow หลัก (login, checkout, ฯลฯ)
- รัน `<npm test>` และ `<npm typecheck>` ก่อน commit ทุกครั้ง

## สิ่งที่ควรทำ (Do)

- ตรวจสอบ types ให้ตรงกับ backend/API schema เสมอ
- ใช้ `next/image` แทน `<img>` เพื่อ optimize รูปภาพ
- ใช้ `next/link` สำหรับ internal navigation
- เขียน accessible markup (semantic HTML, aria-label เมื่อจำเป็น)
- อัปเดต README/CLAUDE.md เมื่อมีการเปลี่ยนแปลงโครงสร้างหรือ convention สำคัญ

## สิ่งที่ไม่ควรทำ (Don't)

- ห้าม hardcode ค่า secret/API key ในโค้ด ให้ใช้ environment variables (`.env.local`)
- ห้ามใส่ `"use client"` โดยไม่จำเป็น
- ห้ามแก้ไฟล์ใน `components/ui/` โดยตรงถ้าเป็น component จาก library (เช่น shadcn) ให้ extend/wrap แทน
- ห้าม commit โค้ดที่ยังไม่ผ่าน lint/typecheck

## หมายเหตุเพิ่มเติม

### Theme (light / dark / system)

- ธีมถูก stamp ลง `<html data-theme>` ด้วย inline script ใน `src/app/layout.tsx` ก่อน paint เพื่อกัน FOUC — ห้าม hardcode `data-theme` กลับเข้าไป
- logic อยู่ที่ `src/lib/theme.ts` (localStorage key `smtrack.theme`) และ `src/store/useThemeStore.ts` ส่วน UI คือ `src/components/layout/ThemeToggle.tsx`
- สีของกราฟ recharts มาจาก CSS variable ใต้ `.viz-root` ใน `globals.css` ซึ่งอ้างอิง `:root[data-theme='dark']` เท่านั้น ไม่ต้องพึ่ง `prefers-color-scheme`
- component ที่อ่านค่าเริ่มต้นจาก localStorage (เช่น token) ต้องกันด้วย `useHydrated()` (`src/hooks/useHydrated.ts`) ไม่งั้น hydration ไม่ตรง

### แบรนด์ (THANES)

- ไฟล์อยู่ที่ `public/images/` — `logo/` (T mark), `banner/` (wordmark), `meta/` (favicon, apple touch icon, og image); `src/proxy.ts` ต้องยกเว้น `images/` ไม่งั้นหน้า login โหลดรูปไม่ได้
- ใช้ `AppLogo` และ `ThanesWordmark` ใน `components/ui/`
- `src/app/favicon.ico` ต้องมี PNG แบบ RGBA ข้างใน ไม่งั้น Next ขึ้น 500 ทุกหน้า (ไฟล์ใน `meta/` ยังไม่ใช่)
- รูป og ต้องตั้ง `NEXT_PUBLIC_SITE_URL` ตอน build ถึงจะได้ URL เต็มที่ถูกต้อง (CI ใช้ `https://siamatic.work` เป็นค่าเริ่มต้น)

### ขนาดตัวอักษร

- type scale ของ Tailwind (`--text-*`) และ `body` ถูกลดเหลือ 88% ที่ `@theme inline` ใน `src/app/globals.css` โดยไม่แตะ `html` เพื่อไม่ให้ rem ของ spacing เปลี่ยน
- DaisyUI hardcode font-size ใน layer ของตัวเอง จึง override ไว้ใน `globals.css` ด้วย (`.btn`, `.input-*`, `.table-*`, `.badge-*` ฯลฯ) — ถ้าเพิ่ม component ของ daisy ตัวใหม่ที่มีขนาด font ต้องเพิ่ม override คู่กัน
- ค่า px ใน JS (recharts tick, Avatar, แผนที่) ปรับเองแล้ว

### Auth v2 (กำลังย้าย ดู `docs/plans/multi-product.md`)

- token มี `tier`, `tenantId`, `departmentIds` (ไม่มี `hosId`/`wardId` แล้ว) และ role เป็น string ใดก็ได้ แสดงด้วย `roleLabel()`
- access token อายุ 15 นาที — อายุ cookie และ session ใช้ `exp` ของ **refresh token** (`getSessionExpiry`)
- refresh มีทางเดียวคือ `refreshSession()` ใน `src/lib/apiClient.ts` (single-flight) logout เฉพาะเมื่อ server ปฏิเสธ ไม่ใช่เมื่อเน็ตหลุด
- 202 จาก `/log` ถูกโยนเป็น `RestoringError` และ TanStack Query retry ตาม `retryAfterSeconds`

### SSE stream การแจ้งเตือน

- `/stream?channels=device,notification` มี EventSource **ตัวเดียวทั้งแอป** อยู่ที่ `RealtimeFeedProvider` (`src/components/features/realtime/RealtimeFeedProvider.tsx`, mount ใน `src/app/(main)/layout.tsx`) ผลลัพธ์ฝั่งการแจ้งเตือนเก็บใน `src/store/useNotificationFeedStore.ts` ส่วน event `device` ใช้ patch React Query cache ของ `['devices']` ตรง ๆ — `src/app/(main)/layout.tsx` ยัง mount `NotificationToastEmitter` (`src/components/features/notifications/NotificationToastEmitter.tsx`) คู่กันเพื่อโชว์ toast ของแจ้งเตือนที่เข้ามาระหว่างเปิดแอป
- component ที่ต้องใช้ข้อมูล/สถานะ stream กลาง (`NotificationBell`, `RecentNotificationsTicker`) ให้อ่านจาก store ห้ามเรียก `useSse`/`useSseChannels` เพิ่มเอง
- ส่วน `useNotificationLiveFeed` / `useTelemetryLiveFeed` เป็น stream ราย serial คนละหน้าที่กัน ยังเปิด connection ของตัวเองตามปกติ
- API ไม่มี endpoint การแจ้งเตือนรวมทุกอุปกรณ์ ตัวเลขใน bell จึงนับเฉพาะ event ที่เข้ามาระหว่างเปิดแอป
- `useSseChannels` (`src/hooks/useSse.ts`) มี reconnect ในตัวด้วย exponential backoff + jitter (base 1s, cap 30s, ไม่จำกัดจำนวนครั้ง) เมื่อ connection หลุดจะไม่ค้าง `error` เฉย ๆ — จะลอง reconnect เองเรื่อย ๆ โดยไม่ต้อง refresh หน้า, สถานะระหว่างรอ retry คือ `reconnecting` (ดู `SseStatus`)
- UI ไม่แสดงป้ายสถานะ stream (ตั้งใจเอาออกเพื่อคืนพื้นที่) — `TelemetryLiveFeed` / `NotificationLiveFeed` จึงเปิด stream แล้ว `return null`
- การย้อนกลับจากหน้าย่อยใช้ breadcrumb บน topbar (`getBreadcrumbs` ใน `navItems.ts`) ไม่ต้องใส่ลิงก์ "กลับ" ในหน้า

### หลายระบบ (multi-product)

- `src/lib/products/` เก็บส่วนกลาง: `ProductId` (`smtrack` / `legacy` / `tlog`), `DeviceSummary` (`key = product:id`), `smtrackDevicePath()` — ลิงก์ไปหน้าอุปกรณ์ต้องใช้ helper นี้
- `NEXT_PUBLIC_ENABLED_PRODUCTS` เปิด/ปิดระบบ (ไม่ตั้ง = `smtrack`) เป็น build-time env ต้องส่งเป็น build arg ใน Docker
- หน้าของแต่ละระบบอยู่ใต้ `/<product>/...` และ component ใน `components/features/<product>/` — `/notifications`, `/repairs`, `/warranty` เป็นของ SMtrack แต่ยังอยู่ที่ root ส่วน `/devices/*` เดิม redirect ใน `next.config.ts`
- เพิ่มหน้าให้ระบบใหม่: ใส่เมนูใน `PRODUCT_NAV_ITEMS` (`navItems.ts`) และให้ layout ของ route เรียก `notFound()` เมื่อระบบไม่ได้เปิด

### ระบบที่ tenant ใช้ได้ (claim `products`)

- แต่ละ tenant เปิดใช้ระบบไม่เท่ากัน ตั้งที่ auth และมากับ token — component ฝั่ง client ต้องใช้ `useProducts()` (env ∩ claim, ว่างก่อน hydrate) ห้ามใช้ `ENABLED_PRODUCTS` / `isProductEnabled` ตรง ๆ ยกเว้น `notFound()` ใน layout
- หน้าของระบบใดต้องอยู่ใต้ `ProductGuard` (`components/features/auth/`) รวม `/notifications`, `/repairs`, `/warranty` และ `/settings/{devices,firmware,backup}` ที่เป็นของ smtrack; เมนูในตั้งค่าใช้ `NavItem.product` ส่วน `/settings/backup/legacy` และ `/settings/firmware/tlog` อยู่นอก layout ของระบบ จึงเรียก `notFound()` และครอบ `ProductGuard` ในหน้าเอง
- ไม่มีระบบนั้น = ห้ามยิง API หรือเปิด stream ของมัน (backend ตอบ 403) — `useSseChannels(null)` = ไม่เปิด
- ไม่มี claim หรือ `Tenant.products` = auth รุ่นเก่า ให้ถือว่าไม่จำกัด ส่วน `[]` = ไม่ได้เปิดสักระบบ
- ฟอร์มที่เลือก tenant ให้อุปกรณ์ต้องกรองด้วย `tenantsWithProduct()` เพราะ backend ไม่รู้ product ของ tenant ปลายทาง
- แก้ที่ `TenantProductsSection` ในโมดัลแก้ไข tenant; e2e อยู่ที่ `e2e/tenant-products.spec.ts` (token ปลอม ไม่ต้อง login)

### ภาพรวมรวมหลายระบบ (`/`)

- เปิดแค่ `smtrack` = หน้าเดิม, เปิดระบบอื่นด้วย = `MultiProductOverview` (`components/features/overview/`)
- แต่ละระบบมี query ของตัวเองใน `useOverviewDevices` (ระบบหนึ่งล่มต้องไม่ล้มทั้งหน้า) และแปลงเป็น `OverviewDevice` ใน `src/lib/products/overview.ts`
- อุณหภูมิทุกค่าต้องมีเวลาของข้อมูลกำกับ — `/log/devices` ไม่มีอุณหภูมิ จึงดึง telemetry เฉพาะแถวที่แสดง
- legacy ดึงทุกหน้า (`getAllLegacyDevices`) — ต้อง deploy `legacy_backend` ที่แก้ query รายการอุปกรณ์แล้วก่อนเปิดใช้ (`docs/issues/01-*`)

### legacy (`/legacy/*`)

- API อยู่ที่ `src/lib/api/legacy/` ใช้ `legacyApiClient` (`NEXT_PUBLIC_LEGACY_API_BASE_URL`)
- **เวลาจาก legacy เป็นเวลาไทยที่ติดป้าย `Z`** แสดงด้วย `formatLegacyDateTime` / `formatLegacyTick` และเทียบกับ "ตอนนี้" ผ่าน `legacyInstant` เท่านั้น ห้ามใช้ formatter ใน `@/lib/utils`
- `token` ของอุปกรณ์เป็นความลับ (`legacy_backend` ที่ยังไม่ได้ deploy ตัวแก้ยังส่งมากับ `GET /device`) — Zod schema ตัดทิ้ง อย่าเพิ่ม field นี้; ช่องทางเดียวที่ตั้งใจให้คือ `GET /device/:sn/token` (SUPER, SERVICE)
- ห้ามเรียก `GET /device/:sn` และ `GET /templog/:sn` (คืน log ของเครื่องจำนวนมาก — `/device/:sn` จำกัด 1,000 แถวเมื่อ deploy ตัวแก้แล้ว) หน้ารายละเอียดใช้ `getLegacyDevice()` ที่ค้นด้วย `filter=sn`
- ไม่มี SSE จึง refetch ตามรอบ (`useLegacyQueries`), รายการแจ้งเตือนแบ่งหน้าฝั่ง client
- `hospital`/`ward` ใช้ id เดียวกับ tenant/department ของ auth และ legacy เก็บชื่อไว้บนอุปกรณ์เอง ต้องส่ง `hospitalName`/`wardName` คู่กับ id เสมอ
- การเขียนทุกอย่างปิดจนกว่าจะ cutover (`NEXT_PUBLIC_LEGACY_WRITES_ENABLED=true`) ฟังก์ชันเขียนใหม่ต้องเรียก `assertLegacyWritable()`
- `/settings/backup/legacy` export ได้เฉพาะเดือนที่จบแล้วและยังไม่มีไฟล์ (`exportBlocker`) — export ซ้ำจะเขียนทับ archive ด้วยข้อมูลที่อาจเหลือไม่ครบ

### tlog (`/tlog/*`)

- backend คือ `foam` (wiki `../docs/tlog/`) ไม่มี CORS จึงเรียกผ่าน proxy `src/app/api/tlog/[...path]/route.ts` → `TLOG_API_BASE_URL` (env ฝั่ง server อ่านตอนรัน) proxy ส่งต่อ GET/POST/PATCH/DELETE โดยให้ `foam` ตรวจสิทธิ์ และ `/api/*` ไม่ผ่าน `src/proxy.ts`
- `tlogApiClient` ไม่แกะ envelope, field เป็น snake_case, list ใช้ `limit`/`offset` ไม่มี `total` (records/events เรียงเก่า → ใหม่ ต้องดึงให้ครบด้วย `getAllPages`)
- เวลาเป็น UTC จริง ใช้ formatter ใน `@/lib/utils` ได้ (ต่างจาก legacy)
- แผนที่เส้นทางในหน้า trip (`TlogRouteCard` → `TlogRouteMap`) ใช้ Leaflet + OpenStreetMap ทำตามแอป iOS พิกัดมาจาก records ที่หน้า trip โหลดอยู่แล้ว — เบราว์เซอร์ดึง tile จาก `tile.openstreetmap.org` ตรง (มีนโยบายจำกัดการใช้งานหนัก), โหลดแผนที่ด้วย `next/dynamic` `ssr: false` และ e2e ต้อง mock tile; หมุดมีเลขลำดับการเดินทาง (จุดติดกันในรัศมี 50 ม. นับเป็นตำแหน่งเดียว, `groupStops` ซ่อน/รวมเลขที่ทับกันตามระดับซูม โดยไม่ทิ้งจุดเริ่ม จุดสุดท้าย และแจ้งเตือน)
- สถานะติดต่อใช้ `tlogConnectivity(last_seen_at)` **ห้ามใช้ `online`**
- SSE อ่านด้วย fetch stream (`useTlogStream`) หนึ่ง connection ต่อแท็บ mount ที่ `(main)/layout.tsx` เมื่อเปิด tlog ห้ามเปิดเพิ่ม — ข้อมูลอุปกรณ์อ่านจาก React Query cache ที่ถูก patch, `alarm` และสถานะ stream อ่านจาก `useTlogAlarmStore`
- การจัดการใช้ `canManageTlog` (SUPER, ADMIN ตาม `JWT_ADMIN_ROLES`), ฝั่ง `foam` ปฏิเสธ field ที่ไม่รู้จักใน body
- เฟิร์มแวร์: อัปโหลด (multipart `POST /firmwares/upload`)/ลบ ทำได้เฉพาะ SUPER (`canPublishTlogFirmware`) ไฟล์เก็บบน storage โดย `foam` dashboard ไม่ถือ S3 key; ADMIN สั่ง OTA และยกเลิก hotfix ได้
- หน้ารายเครื่องไม่มีการ์ดตั้งค่าบนหน้า: ค่าตั้ง, Wi-Fi, ประวัติคำสั่ง และ OTA อยู่ใน modal ของ `TlogSettingsDialog` ซึ่ง mount เนื้อหาเฉพาะตอนเปิด (ปิดแล้วรหัส Wi-Fi ต้องไม่ค้าง)
- ค่าตั้งสร้างฟอร์มจาก `editable` ที่อุปกรณ์รายงาน ล็อก `trip_locked` ระหว่าง trip และส่งเฉพาะค่าที่เปลี่ยน
- **รหัส Wi-Fi ห้ามผ่าน `useMutation`** (mutation cache เก็บ variables) ให้เรียก `pushTlogConfig` ตรงและล้าง state หลังส่ง
- broker เก็บ config ล่าสุดฉบับเดียว `foam` จึงรวมคำสั่งที่ยัง `pending` เข้า rev ใหม่และเปลี่ยน rev เก่าเป็น `superseded` (ดู `docs/issues/15-*`)

### สอง backend service — เลือก client ให้ถูก

| Resource | Client | Base URL |
| --- | --- | --- |
| อุปกรณ์, โพรบ, ซ่อม, config, telemetry, กราฟ, การแจ้งเตือน, backup, เฟิร์มแวร์ | `apiClient` | `NEXT_PUBLIC_API_BASE_URL` |
| login/refresh, ผู้ใช้, tenant, department, reset password, health | `authApiClient` | `NEXT_PUBLIC_AUTH_API_BASE_URL` |

- ทั้งสองตัวสร้างจาก `createApiClient` ใน `src/lib/apiClient.ts` ซึ่งใส่ token และ 401 auto-refresh (single-flight ร่วมกัน) ให้ทุก client ระบบใหม่ที่ envelope ต่างออกไปให้ส่ง `unwrap` ของตัวเองเป็น argument ที่สอง
- interceptor `toApiError` ถูกลงทะเบียนก่อน interceptor refresh ดังนั้น refresh handler จะได้ `ApiError` ไม่ใช่ `AxiosError` — `ApiError` จึงพก `config` ติดไปด้วยเพื่อให้ retry request เดิมได้ อย่าถอด field นี้ออก
- envelope ของสอง service ไม่เหมือนกัน: log service ส่ง `statusCode` มาด้วย ส่วน auth service มีแค่ `{ message, success, data }` — `toApiError` จึง fallback ไปใช้ HTTP status
- endpoint ที่ผลลัพธ์เป็น **string ไม่ใช่ entity**: `PATCH /reset/:username`
- reset ใช้ **username** ไม่ใช่ id และทุกคนยกเว้น tier SUPER ต้องส่ง `oldPassword` ของบัญชีเป้าหมาย หลังเปลี่ยนรหัสตัวเองต้องพาไป login ใหม่
- การให้ role และแก้/ลบผู้ใช้ติด role ceiling ตาม `tier` (`assignableRoles` / `canAssignTier` ใน `permissions.ts`) ตัวเลือก role มาจาก `GET /auth/role?kind=`
- `POST /user` รับ **JSON เท่านั้น** (handler ไม่อ่าน FormFile) ส่วน `PUT /user/:id`, `POST|PUT /tenant` รับไฟล์ผ่าน form field ชื่อ `image` — ใช้ `toFormData`/`hasFile` จาก `src/lib/api/formData.ts` ส่วนรูปผู้ใช้ส่งเป็น PUT แยก (`updateUserPicture`) เพราะ `departmentIds` ผ่าน multipart ยังไม่ยืนยันว่า server อ่านได้

### เมนูตั้งค่า (`/settings/*`)

- โครง: `/settings` redirect ไป `/settings/account` แล้วมี `notifications` (ตั้งค่าเสียงแจ้งเตือน), `users`, `tenants`, `devices`, `firmware`, `firmware/tlog`, `backup`, `backup/legacy` เป็น sub-route
- หน้า backup และคลังเฟิร์มแวร์ของทุกระบบอยู่ในเมนูตั้งค่าเท่านั้น (ห้ามใส่ในเมนูหลัก) เห็นและเข้าได้เฉพาะ SUPER (`canManageSystemFiles`)
- ไม่มีเมนู/route แยกสำหรับ department — จัดการผ่าน section ในโมดัลแก้ไข tenant (`TenantDepartmentsSection`) ที่ `/settings/tenants` (`/settings/hospitals` เป็น redirect) แก้ label profile ได้ในโมดัลเดียวกัน (`TenantLabelsSection`)
- ห้ามเขียนคำว่า "โรงพยาบาล"/"วอร์ด" ตายตัวใน UI (ใช้นอกโรงพยาบาลด้วย) ให้ใช้ `useTenantWords(tenant?)`: ระบุ tenant = คำของ tenant นั้น, ไม่ระบุ = คำร่วมของทุก tenant ที่เห็น (ต่างกัน = "องค์กร"/"แผนก") เมนูที่ชื่อขึ้นกับ label ใช้ `NavItem.word`
- `PUT /auth/tenant/:id/labels` แทนที่ทั้งชุด และ `GET` เติมค่าเริ่มต้นมาให้ จึงส่งเฉพาะ key ที่ต่างจากค่าเริ่มต้น (`toLabelsPayload`)
- dialog ที่ portal ออกจากในฟอร์มต้องมี `onSubmit={(e) => e.stopPropagation()}` เพราะ React ส่ง event ขึ้นตามต้นไม้ component ไม่ใช่ DOM
- หน้าตั้งค่าไม่มี `<h1>` รวม (ชื่อหน้าอยู่ใน breadcrumb) — หน้าย่อยใส่แค่หัวข้อระดับการ์ด
- เมนูย่อยประกาศใน `NavItem.children` (`src/components/layout/navItems.ts`) พร้อม `can` predicate ส่วน `SidebarNav` เป็นตัวกรองตาม role (ต้องผ่าน `useHydrated()` ก่อน ไม่งั้น hydration ไม่ตรง)
- `src/proxy.ts` เช็คแค่ว่ามี token cookie **ไม่ได้เช็ค role** — หน้าที่จำกัดสิทธิ์ต้องครอบด้วย `SettingsGuard` (รับ prop เป็น key ไม่ใช่ function เพราะ page เป็น Server Component ส่ง function ข้าม boundary ไม่ได้)
- สิทธิ์ใน `src/lib/permissions.ts`: route ของ `/auth` ตัดสินด้วย `tier` ส่วน `/log` ตัดสินด้วยชื่อ `role` (ฟังก์ชันรับ user ทั้งก้อน ไม่ใช่ role) — มี `src/lib/permissions.test.ts` ล็อกตารางนี้ไว้
- `/settings/devices` เป็นทะเบียนอุปกรณ์ (เพิ่ม/แก้ไข) ส่วน `/smtrack/devices` เป็นหน้า monitoring — backend ไม่มี endpoint ลบอุปกรณ์
- `/settings/firmware` จัดการคลังเฟิร์มแวร์ (แยกจาก `hardware.firmware` ที่เป็นเวอร์ชันติดตั้งจริงบนอุปกรณ์แต่ละตัวใน `DeviceFormDialog`) — `version` เป็นค่าคงที่หลังสร้าง (แก้ไม่ได้, backend เมินถ้าส่งไปตอนอัปเดต), อัปโหลดซ้ำ version เดิมได้ 409, ดาวน์โหลดไฟล์ต้องลิงก์ตรงไป `GET /firmware/download/:version` (stream binary ดิบ ไม่ผ่าน `apiClient`/envelope)

### อุปกรณ์ผูกกับ tenant / department ของ auth

- `Device` มี `tenantId` และ `departmentId` (ไม่มี `ward` แล้ว) `/log` ไม่เก็บชื่อ ต้อง join กับ `useTenants()` (`GET /auth/tenant` พร้อม `departments`) และเรียกชื่อระดับด้วย `tenantLabel()`
- backend ไม่ตรวจว่า department อยู่ใน tenant ที่ส่งมา ฟอร์มต้องกรองเอง
- `PUT /log/devices/:serial` ใช้ **serial** ไม่ใช่ `Device.id`; `serial`/`staticName` แก้ผ่านฟอร์มไม่ได้ (เปลี่ยนกล่องใช้ swap)
- `ward` ที่เหลือใน `Repair` เป็นข้อความอิสระ ไม่ใช่ `departmentId`

### หน้า public (legal)

- `/privacy-policy` และ `/terms-conditions` อยู่ใน `src/app/(legal)/` เป็น static page นอก auth guard โดยตั้งใจ — mobile app ลิงก์มาที่ path นี้ ห้ามเปลี่ยน path
- `src/proxy.ts` ยกเว้นผ่าน `PUBLIC_PATHS`; ถ้าเพิ่มหน้า public ใหม่ต้องเพิ่มที่นั่นด้วย และ layout ห้ามอ่าน token/store ของ auth
- เนื้อหาคัดลอกจาก siamatic.co.th ตามต้นฉบับ (JSX ในแต่ละ `page.tsx`, กรอบใช้ `LegalDocument`); e2e อยู่ที่ `e2e/legal.spec.ts`

### เลขเวอร์ชันบน UI

- มาจาก git tag ไม่ใช่ `package.json` — CI ส่ง `git describe --tags --always` เป็น build arg `APP_VERSION` แล้ว `appVersion()` ใน `next.config.ts` แปลงเป็น `NEXT_PUBLIC_APP_VERSION` (ตรง tag = `0.2.0`, หลัง tag = `0.2.0-3-g1286735`, ไม่มี APP_VERSION = ใช้ `package.json`)
- ออกเวอร์ชันใหม่: ติด tag ก่อน push เสมอ `git tag v0.2.0 && git push origin main v0.2.0` ถ้า push main ก่อนแล้วค่อย tag ทีหลัง image ที่ build ไปแล้วจะไม่เปลี่ยนเลข

### ข้อควรระวังเรื่อง e2e

- รันด้วย `E2E_ADMIN_USERNAME` / `E2E_ADMIN_PASSWORD` ไม่งั้นเทสที่ต้อง login จะถูกข้ามเงียบ ๆ
- `playwright.config.ts` เปิดครบทุกระบบ และชี้ legacy ไป host ปลอม — `e2e/products.spec.ts` mock legacy/tlog ใน browser ห้ามให้ e2e ยิง legacy จริง

Playwright ใช้ strict mode — ข้อความที่ assert ในเทส (เช่น `อุปกรณ์ทั้งหมด`, `การแจ้งเตือนล่าสุด`) ต้อง match ได้ตัวเดียวในหน้านั้น ระวังหัวข้อ dropdown/การ์ดที่ใช้คำซ้ำกัน

การ match ชื่อ role ของ Playwright เป็น **substring** โดยค่าเริ่มต้น — เมนู `อุปกรณ์` กับ `จัดการอุปกรณ์` จึงชนกัน ต้องใส่ `{ exact: true }` (ดู `e2e/devices.spec.ts`)
