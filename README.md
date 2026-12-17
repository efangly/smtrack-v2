# SMtrack Dashboard

เว็บติดตามอุณหภูมิของ 3 ระบบใน dashboard เดียว: SMtrack (`/log`), SMtrack รุ่นเดิม (`/legacy`) และ tlog (`foam`)
login และองค์กรมาจาก auth service ตัวเดียวกัน

## เริ่มใช้งาน

```bash
npm install
npm run dev   # http://localhost:3100
```

ตั้งค่าใน `.env.local` (ไม่ commit)

| ตัวแปร | ใช้ทำอะไร | อ่านตอน |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | log service | build |
| `NEXT_PUBLIC_AUTH_API_BASE_URL` | auth service | build |
| `NEXT_PUBLIC_ENABLED_PRODUCTS` | ระบบที่เปิด เช่น `smtrack,legacy,tlog` (ไม่ตั้ง = `smtrack`) | build |
| `NEXT_PUBLIC_LEGACY_API_BASE_URL` | legacy backend | build |
| `NEXT_PUBLIC_LEGACY_WRITES_ENABLED` | `true` = เปิดการเขียน legacy (หลัง cutover เท่านั้น) | build |
| `NEXT_PUBLIC_SITE_URL` | URL ของเว็บนี้ ใช้กับรูปตัวอย่างตอนแชร์ลิงก์ | build |
| `TLOG_API_BASE_URL` | ปลายทางของ proxy tlog | รัน (ฝั่ง server) |

ตัวแปร build-time ต้องส่งเป็น build arg ใน Docker

## ตรวจก่อน commit

```bash
npm run typecheck && npm run lint && npm test
```

e2e (ต้องมีบัญชีทดสอบ และปิด dev server ที่เปิดค้างไว้ก่อน):

```bash
E2E_ADMIN_USERNAME=... E2E_ADMIN_PASSWORD=... npx playwright test
```

## Deploy

push เข้า `main` → `.github/workflows/ci-cd.yml` ตรวจโค้ด, build image `siamatic/smtrack-dashboard` แล้วแก้ tag ใน `efangly/thanes-configs` โฟลเดอร์ `dashboard` ให้ Argo CD sync (ขั้นตอนติดตั้งครั้งแรกอยู่ใน README ของโฟลเดอร์นั้น)
ค่า `NEXT_PUBLIC_*` ของ production ตั้งด้วย repository variables ของ GitHub

## เอกสาร

- [`CLAUDE.md`](CLAUDE.md) — convention และข้อควรระวังของแต่ละระบบ
- [`docs/plans/multi-product.md`](docs/plans/multi-product.md) — แผนและสถานะ
- [`docs/issues/`](docs/issues/README.md) — ปัญหาค้าง
