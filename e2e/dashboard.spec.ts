import { test, expect } from '@playwright/test'

test('dashboard overview loads without console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.route('http://legacy.test.invalid/**', (route) => route.abort())
  await page.route('**/api/mcold/**', (route) => route.abort())

  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'อุปกรณ์ทุกระบบ' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'การแจ้งเตือนล่าสุด' }),
  ).toBeVisible()

  // request ที่ปิดไว้ข้างบนไม่นับเป็นความผิดของหน้า
  expect(
    errors.filter((text) => !/net::ERR_|Failed to load resource/.test(text)),
  ).toEqual([])
})
