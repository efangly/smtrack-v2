# env บางตัวไม่ถูกบันทึกใน repo

- **repo:** dashboard
- **ความสำคัญ:** ต่ำ — แต่จะเจอตอน deploy
- **หลักฐาน:** ยืนยันจาก `.gitignore`
- **สถานะ:** บางส่วน — commit `.env.example` และเพิ่ม build arg `NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL` แล้ว **เหลือค่า URL จริงของ bucket รูป**

## ปัญหา

`.gitignore` มี `.env*` จึง **`.env.example` ไม่เคยถูก commit** คนอื่นไม่เห็นรายการ env
`NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL` ไม่ได้ตั้งทั้งใน `.env.local` และ `Dockerfile` รูปตำแหน่งติดตั้งจึงน่าจะไม่ขึ้น
env ที่ต้องมีตอน deploy: `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_AUTH_API_BASE_URL`, `NEXT_PUBLIC_AUTH_SYNC_ACTIVE`, `NEXT_PUBLIC_ENABLED_PRODUCTS`, `NEXT_PUBLIC_LEGACY_API_BASE_URL`, `NEXT_PUBLIC_LEGACY_WRITES_ENABLED` (build) และ `MCOLD_API_BASE_URL` (ตอนรัน)

## สิ่งที่ต้องทำ

เพิ่ม `!.env.example` ใน `.gitignore` ตรวจว่าไฟล์ไม่มีความลับแล้ว commit; หาค่า base URL ของรูปและเพิ่มเป็น build arg

## แก้แล้วเมื่อ

`git ls-files .env.example` เจอไฟล์ และรูปอุปกรณ์แสดงได้
