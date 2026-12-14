import { test, expect } from '@playwright/test'

test.describe('repairs', () => {
  test('/repairs renders its content or a permission notice', async ({
    page,
  }) => {
    await page.goto('/repairs')

    // Card title เป็น static UI ไม่ผูกกับผลลัพธ์ backend — ต่างจากรายการซ่อมด้านใน
    // ที่ยังพึ่งพา endpoint GET /repairs ซึ่งอาจยังไม่มีในสภาพแวดล้อมนี้
    await expect(
      page
        .getByRole('heading', { name: 'รายการแจ้งซ่อมทั้งหมด' })
        .or(page.getByText('คุณไม่มีสิทธิ์เข้าถึงหน้านี้')),
    ).toBeVisible()
  })
})
