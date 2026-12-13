# งานที่ต้องมีก่อน cutover ของ legacy

- **repo:** legacy_backend, dashboard, infra
- **ความสำคัญ:** สูง — บล็อกการเปิดใช้จริง
- **หลักฐาน:** จาก wiki `legacy/overview.md`, `legacy/data-sync.md` และโค้ด
- **สถานะ:** เปิด

## ปัญหา

- `modernize` รับเฉพาะ token ของ auth v2 (`4b9fe1d`) ต้อง deploy พร้อม cutover และ `JWT_SECRET` ต้องตรงกับ auth v2
- ยังไม่มีการส่ง alert (socket / Firebase) ที่ระบบเก่าทำใน `smtrack-insert-templog`
- ยังไม่ consume `update-hospital` / `update-ward` ชื่อโรงพยาบาล/วอร์ดบนอุปกรณ์จะค้างค่าเดิมหลังปิดระบบเก่า
- หลัง cutover จึงตั้ง `NEXT_PUBLIC_LEGACY_WRITES_ENABLED=true` (build arg ของ dashboard) และต้องหยุด sync ก่อน

## สิ่งที่ต้องทำ

ทำ checklist "ก่อนวันเปิดใช้งานจริง" ใน `../docs/legacy/data-sync.md` และเติมข้อที่ขาดข้างบน

## แก้แล้วเมื่อ

อุปกรณ์จริงส่ง log เข้าระบบใหม่แล้วมีกราฟและ alert และ sync ถูกถอดแล้ว
