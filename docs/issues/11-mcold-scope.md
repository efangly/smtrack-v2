# สิทธิ์ของ mCOLD ไม่ตรงกับ `/log`

- **repo:** foam (+ infra)
- **ความสำคัญ:** กลาง
- **หลักฐาน:** จาก wiki และ README ของ foam ส่วนค่า env บน server ยังไม่ยืนยัน
- **สถานะ:** เปิด

## ปัญหา

- `SUPER` เห็นเฉพาะ tenant ของ token ไม่เห็นข้าม tenant แบบ `/log`
- ค่าเริ่มต้น `JWT_ADMIN_ROLES=SUPER,ADMIN` ทำให้ `SERVICE` และ `LEGACY_ADMIN` เป็นอ่านอย่างเดียว (dashboard ซ่อนปุ่มจัดการตามค่าเริ่มต้นนี้ใน `canManageMcold`)

## สิ่งที่ต้องทำ

ตัดสินว่าต้องการมุมมองข้าม tenant ไหม และตั้ง `JWT_ADMIN_ROLES` ของ deployment

## แก้แล้วเมื่อ

บัญชี SERVICE / SUPER เห็นและเขียนได้ตามที่ตกลง และ dashboard ใช้กติกาเดียวกันกับปุ่ม
