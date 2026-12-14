import { test, expect } from '@playwright/test'

test.describe('warranty', () => {
  test('/warranty renders its content or a permission notice', async ({
    page,
  }) => {
    await page.goto('/warranty')

    // Card title เป็น static UI ไม่ผูกกับผลลัพธ์ backend — ต่างจากรายการประกันด้านใน
    // ที่ยังพึ่งพา resource GET /warranty ซึ่งยังไม่มีอยู่จริงในสภาพแวดล้อมนี้
    await expect(
      page
        .getByRole('heading', { name: 'รายการประกันอุปกรณ์ทั้งหมด' })
        .or(page.getByText('คุณไม่มีสิทธิ์เข้าถึงหน้านี้')),
    ).toBeVisible()
  })
})
