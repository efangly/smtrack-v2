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
