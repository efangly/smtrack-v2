# `docker compose up` ของ legacy_backend พังเพราะดึง image MinIO ไม่ได้

- **repo:** legacy_backend
- **ความสำคัญ:** ต่ำ — กระทบเฉพาะการพัฒนา
- **หลักฐาน:** ลองในเครื่อง 2026-12-13
- **สถานะ:** แก้แล้ว (`25cebe8`, `modernize`, ยังไม่ push) — ใช้ RustFS 1.0.7 + `aws-cli` สร้าง bucket, `docker compose up` ครบและ export ได้

## ปัญหา

image `minio/mc` (tag ที่ระบุ) ดึงจาก Docker Hub ไม่ได้ ตอนทดสอบใช้ `rustfs/rustfs` แทนและสร้าง bucket เอง

## สิ่งที่ต้องทำ

เปลี่ยน `minio` / `minio-init` ใน `docker-compose.yml` เป็น RustFS (production ใช้อยู่แล้ว)

## แก้แล้วเมื่อ

`docker compose up` บนเครื่องที่ไม่มี image ค้างรันได้ครบ และ export เดือนทดสอบได้
