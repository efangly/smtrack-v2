import { test, expect } from '@playwright/test'

// หน้า public — ต้องเปิดได้โดยไม่มี token (mobile app ใช้ลิงก์เหล่านี้)
test.use({ storageState: { cookies: [], origins: [] } })

const PAGES = [
  { path: '/privacy-policy', heading: 'นโยบายความเป็นส่วนตัว' },
  { path: '/terms-conditions', heading: 'ข้อกำหนดในการให้บริการ' },
]

test('หน้า login มีลิงก์ไปนโยบายและข้อกำหนด', async ({ page }) => {
  await page.goto('/login')
  for (const { path, heading } of PAGES) {
    await expect(page.getByRole('link', { name: heading })).toHaveAttribute(
      'href',
      path,
    )
  }
})

for (const { path, heading } of PAGES) {
  test(`${path} เปิดได้โดยไม่ต้อง login`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(path)
    await expect(
      page.getByRole('heading', { name: heading, level: 1 }),
    ).toBeVisible()
  })
}
