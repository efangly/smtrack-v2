# ปัญหาค้างของโปรเจกต์ multi-product

หนึ่งไฟล์ = หนึ่ง session เริ่มด้วย: `แก้ issue ตาม docs/issues/<ชื่อไฟล์>`
แก้เสร็จให้เปลี่ยน "สถานะ" ในไฟล์ และขีดออกจากตารางนี้

ภาพรวมงานอยู่ที่ [`../plans/multi-product.md`](../plans/multi-product.md) · repo พี่น้องอยู่ที่ `../<ชื่อ repo>` จาก root ของ dashboard

| # | เรื่อง | repo | ความสำคัญ |
|---|---|---|---|
| 01 | [`/legacy` บน test ตอบ 502/503 เมื่อเรียกรายการอุปกรณ์](01-legacy-test-down.md) | legacy_backend (+ infra) | สูง |
| 02 | [งานที่ต้องมีก่อน cutover ของ legacy](02-legacy-cutover-checklist.md) | legacy_backend, dashboard, infra | สูง |
| 03 | [`GET /legacy/device` ส่ง `token` ของอุปกรณ์ให้ผู้ใช้](03-legacy-device-token-exposed.md) | legacy_backend | สูง |
| 04 | [อุปกรณ์ legacy ที่สร้างจาก dashboard ไม่มีทางได้ token](04-legacy-device-provisioning.md) | dashboard, legacy_backend | กลาง |
| 05 | [export เดือนที่เหลือข้อมูลบางส่วนจะเขียนทับ archive เต็ม](05-legacy-export-overwrite.md) | legacy_backend | สูง |
| 06 | [อีกสอง endpoint ของ legacy โหลด log ไม่จำกัด](06-legacy-unbounded-logs.md) | legacy_backend | กลาง |
| 07 | [อุปกรณ์ legacy 2 เครื่องมีวอร์ดอยู่คนละโรงพยาบาล](07-legacy-ward-tenant-mismatch.md) | ข้อมูล (legacy / auth) | ต่ำ |
| 08 | [`docker compose up` ของ legacy_backend พังเพราะดึง image MinIO ไม่ได้](08-legacy-compose-minio.md) | legacy_backend | ต่ำ |
| 09 | ~~[`POST /auth/logout` ตอบ 500 และ refresh token ยังใช้ได้](09-auth-logout-500.md)~~ (แก้แล้ว) | auth | – |
| 10 | [เกณฑ์ "ขาดการติดต่อ" ของ mCOLD ยังไม่ได้ยืนยัน](10-mcold-connectivity-threshold.md) | dashboard (ต้องให้ทีม product ตัดสิน) | กลาง |
| 11 | [สิทธิ์ของ mCOLD ไม่ตรงกับ `/log`](11-mcold-scope.md) | foam (+ infra) | กลาง |
| 12 | [ส่วนที่ยังไม่เคยตรวจกับของจริง](12-unverified-paths.md) | dashboard | กลาง |
| 13 | ~~[e2e บาง spec ไม่ตรงกับหน้าปัจจุบัน](13-stale-e2e.md)~~ (แก้แล้ว) | dashboard | – |
| 14 | [env บางตัวไม่ถูกบันทึกใน repo](14-env-docs.md) | dashboard | ต่ำ |
| 15 | [คำสั่ง config ของ mCOLD ที่ยังไม่ถึงอุปกรณ์ถูกคำสั่งใหม่ทับ](15-mcold-config-overwritten.md) | foam | สูง |
