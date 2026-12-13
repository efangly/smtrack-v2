# `POST /auth/logout` ตอบ 500 และ refresh token ยังใช้ได้

- **repo:** auth
- **ความสำคัญ:** สูง — logout ไม่ได้ตัด session จริง
- **หลักฐาน:** พบบน test 2026-12-11 ยังไม่ได้ตรวจซ้ำ
- **สถานะ:** เปิด

## ปัญหา

logout ตอบ 500 และ refresh token เดิมยังแลก access token ใหม่ได้

## สิ่งที่ต้องทำ

ดู log ของ auth ตอน logout แก้ แล้วยืนยันว่า refresh token ถูกเพิกถอน

## แก้แล้วเมื่อ

logout ได้ 2xx และ `/auth/refresh` ด้วย token เดิมถูกปฏิเสธ
