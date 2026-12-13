# `POST /auth/logout` ตอบ 500 และ refresh token ยังใช้ได้

- **repo:** auth
- **ความสำคัญ:** สูง — logout ไม่ได้ตัด session จริง
- **หลักฐาน:** พบบน test 2026-12-11 ยังไม่ได้ตรวจซ้ำ
- **สถานะ:** เปิด — อ่านโค้ดแล้วไม่พบบั๊ก รอตรวจ Redis บน test

## ปัญหา

logout ตอบ 500 และ refresh token เดิมยังแลก access token ใหม่ได้

## สิ่งที่ต้องทำ

ดู log ของ auth ตอน logout แก้ แล้วยืนยันว่า refresh token ถูกเพิกถอน

## แก้แล้วเมื่อ

logout ได้ 2xx และ `/auth/refresh` ด้วย token เดิมถูกปฏิเสธ

## ผลอ่านโค้ด (2026-12-14, `auth` `cd2a718`)

- `serviceError` ตอบ 500 เฉพาะ error ที่ wrap error ของ infrastructure · token ผิดหรือไม่ใช่ของตัวเองได้ 400
- ใน `Logout` ทางที่ได้ 500 คือ `RevokeToken` เขียน Redis ไม่สำเร็จ (audit ที่ล้มเหลวแค่ log)
- `checkNotRevoked` ปล่อยให้ refresh ผ่านเมื่ออ่าน Redis ไม่ได้ (ตั้งใจ กันทุกคนหลุดตอน Redis ล่ม)

Redis ของ test ใช้ไม่ได้หรือเขียนไม่ได้ จึงอธิบายได้ทั้งสองอาการ (ยังเป็นสมมติฐาน)
ตรวจ: log `Request failed` ของ pod ตอน logout และ `REDIS_URL` บน test แล้วลอง login → logout → refresh ซ้ำ
