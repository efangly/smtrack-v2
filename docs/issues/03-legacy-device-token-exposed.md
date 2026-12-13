# `GET /legacy/device` ส่ง `token` ของอุปกรณ์ให้ผู้ใช้

- **repo:** legacy_backend
- **ความสำคัญ:** สูง — ความลับของอุปกรณ์รั่ว
- **หลักฐาน:** ยืนยันจากโค้ดและ response จริง
- **สถานะ:** แก้ในโค้ดแล้ว (`7e62f76`, `modernize`) **รอ deploy** — token คืนเฉพาะ `GET /legacy/device/:sn/token` (SUPER, SERVICE)

## ปัญหา

ทุกคนที่เห็นอุปกรณ์ได้ token (ใช้ส่ง log ปลอมในนามเครื่องได้) `POST /legacy/device` ก็ตอบ token กลับมา
dashboard ตัดทิ้งตอน parse แต่ยังเห็นได้ใน network tab

## สิ่งที่ต้องทำ

เอา `token` ออกจาก `select` ของ `findAll` และ response อื่น — ตรวจก่อนว่าแอปมือถือ/เครื่องมือติดตั้งอ่าน field นี้อยู่หรือไม่ (ทำคู่กับ issue เรื่อง provisioning)

## แก้แล้วเมื่อ

ไม่มี endpoint ของผู้ใช้ที่คืน `token` ยกเว้นช่องทาง provisioning ที่ตั้งใจเปิด และมีเทสต์กัน
