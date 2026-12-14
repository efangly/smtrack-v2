# e2e บาง spec ไม่ตรงกับหน้าปัจจุบัน

- **repo:** dashboard
- **ความสำคัญ:** กลาง
- **หลักฐาน:** บันทึกไว้ 2026-12-11 ยังไม่ได้รันซ้ำ
- **สถานะ:** แก้แล้ว — `npx playwright test` ผ่าน 23/23 (แก้หัวข้อที่ล้าสมัย, ตัด login ซ้ำ, เพิ่ม `products.spec.ts`)

## ปัญหา

`backup`, `dashboard`, `notifications` อ้างหัวข้อที่ไม่มีแล้ว ส่วน `repairs`, `warranty` login ซ้ำทั้งที่มี storageState
ยังไม่มี e2e ของ flow legacy และ mCOLD

## สิ่งที่ต้องทำ

รันทุก spec (map `E2E_USERNAME`→`E2E_ADMIN_USERNAME` จาก `.env.local`) แล้วแก้ ระวัง spec ที่มีการเขียนจริง

## แก้แล้วเมื่อ

`npx playwright test` ผ่านทั้งหมด
