import { test, expect } from '@playwright/test'

test('unknown device serial shows the not-found page', async ({ page }) => {
  await page.goto('/smtrack/devices/does-not-exist-serial')
  await expect(
    page.getByRole('heading', { name: 'ไม่พบอุปกรณ์นี้' }),
  ).toBeVisible()
})

test('old device urls redirect to the smtrack routes', async ({ page }) => {
  await page.goto('/devices?page=2')
  await expect(page).toHaveURL('/smtrack/devices?page=2')
})

test('device page breadcrumb shows the name and leads back', async ({
  page,
}) => {
  await page.goto('/smtrack/devices')
  await page.locator('main a[href^="/smtrack/devices/"]').first().click()
  await expect(page).toHaveURL(/\/smtrack\/devices\/.+/)

  const breadcrumb = page.getByRole('navigation', { name: 'breadcrumb' })
  const current = breadcrumb.locator('[aria-current="page"]')
  // การ์ดข้อมูลอุปกรณ์ใช้ชื่อเดียวกันเป็นหัวข้อ — ลองซ้ำจนชื่อโหลดมาแทนรหัส
  await expect(async () => {
    await expect(
      page
        .getByRole('main')
        .getByRole('heading', { name: await current.innerText(), exact: true }),
    ).toBeVisible({ timeout: 1000 })
  }).toPass()
  await breadcrumb.getByRole('link', { name: 'อุปกรณ์' }).click()
  await expect(page).toHaveURL('/smtrack/devices')
})
