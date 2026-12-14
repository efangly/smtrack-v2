# `/legacy` บน test ตอบ 502/503 เมื่อเรียกรายการอุปกรณ์

- **repo:** legacy_backend (+ infra)
- **ความสำคัญ:** สูง — client ทุกตัวที่เรียกรายการอุปกรณ์น่าจะโดน
- **หลักฐาน:** กลไกยืนยันในเครื่องแล้ว ส่วนว่าเป็นสาเหตุที่ test ล่มยังไม่ยืนยัน
- **สถานะ:** เปิด

> ⚠️ หน้าภาพรวม (Phase 10) ดึง `GET /legacy/device` ทุกหน้าทันทีที่เปิด `/` ห้ามเปิด `legacy` ใน
> `NEXT_PUBLIC_ENABLED_PRODUCTS` บน environment ที่ยังไม่ได้ deploy ตัวแก้

## ปัญหา

`GET /legacy/device` ใช้ `log: { take: 1 }` แบบ nested ซึ่ง Prisma ไม่แปลงเป็น `LIMIT` จึงโหลด log ปกติทั้งหมดของทุกเครื่องในหน้า
2026-12-13 บน test: `/legacy/health` ตอบ 200 → เรียก `/legacy/device?perpage=50` ได้ 502 → health เป็น 503

แก้โค้ดแล้ว (`3cc020d` บน branch `modernize`) วัดในเครื่อง ~862 → ~229 MiB **ยังไม่ push / deploy**

## สิ่งที่ต้องทำ

1. ดู log ของ pod ว่าถูก `OOMKilled` หรือไม่
2. push แล้ว deploy ขึ้น test — image เดียวกันมี Phase 5 ด้วย (ดู issue เรื่อง cutover) token v1 จะใช้กับ test ไม่ได้อีก

## แก้แล้วเมื่อ

เรียก `/legacy/device?perpage=50` บน test ได้ 200 และ health ยังตอบ 200 ต่อ
