# env บางตัวไม่ถูกบันทึกใน repo

- **repo:** dashboard
- **ความสำคัญ:** ต่ำ — แต่จะเจอตอน deploy
- **หลักฐาน:** ยืนยันจาก `.gitignore`
- **สถานะ:** บางส่วน — ตั้ง `https://files.siamatic.work/media` ใน CI ไว้ก่อน (path ใหม่ ยังไม่ได้ย้ายรูปมา) ปิดเมื่อย้ายรูปแล้วและเปิดดูได้

## ปัญหา

`.gitignore` มี `.env*` จึง **`.env.example` ไม่เคยถูก commit** คนอื่นไม่เห็นรายการ env
`NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL` ไม่ได้ตั้งทั้งใน `.env.local` และ `Dockerfile` รูปตำแหน่งติดตั้งจึงน่าจะไม่ขึ้น
env ที่ต้องมีตอน deploy: `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_AUTH_API_BASE_URL`, `NEXT_PUBLIC_AUTH_SYNC_ACTIVE`, `NEXT_PUBLIC_ENABLED_PRODUCTS`, `NEXT_PUBLIC_LEGACY_API_BASE_URL`, `NEXT_PUBLIC_LEGACY_WRITES_ENABLED` (build) และ `MCOLD_API_BASE_URL` (ตอนรัน)

## สิ่งที่ต้องทำ

เพิ่ม `!.env.example` ใน `.gitignore` ตรวจว่าไฟล์ไม่มีความลับแล้ว commit; หาค่า base URL ของรูปและเพิ่มเป็น build arg

## แก้แล้วเมื่อ

`git ls-files .env.example` เจอไฟล์ และรูปอุปกรณ์แสดงได้

## ผลตรวจ (2026-12-14)

- รูปที่มีอยู่บน test เป็น URL เต็มของ `drive.siamatic.co.th` แสดงได้โดยไม่ต้องใช้ env นี้
- env นี้ใช้กับ `positionPic` ที่เป็น object key (อัปโหลดผ่าน `/log` v2 → bucket `media`)
- ตรวจหลังตั้ง nginx: อัปโหลดรูปให้อุปกรณ์ทดสอบแล้วเปิดดู
- ตอนย้ายรูป: รูปเดิมถูกเก็บในฐานข้อมูลเป็น URL เต็มของ `drive.siamatic.co.th` ย้ายไฟล์อย่างเดียว dashboard จะยังอ่านจากที่เดิม ต้องแก้ค่าในฐานข้อมูลด้วย
