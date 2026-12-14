import { test, expect } from '@playwright/test'

test('sidebar renders nav links and highlights the active route on desktop', async ({
  page,
}) => {
  await page.goto('/')

  const sidebar = page.getByRole('link', { name: 'SMtrack Dashboard' })
  await expect(sidebar).toBeVisible()

  await expect(page.getByRole('link', { name: 'ภาพรวม', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'การแจ้งเตือน', exact: true })).toBeVisible()
  // ผู้ใช้ทดสอบ (E2E_ADMIN_USERNAME) ต้องมี role ผ่าน canManageService (SUPER/SERVICE) ถึงจะเห็น 2 เมนูนี้
  await expect(
    page.getByRole('link', { name: 'แจ้งซ่อม', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'จัดการประกัน', exact: true }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'การแจ้งเตือน', exact: true }).click()
  await expect(page).toHaveURL('/notifications')
  await expect(page.getByRole('link', { name: 'การแจ้งเตือน', exact: true })).toHaveAttribute('aria-current', 'page')
})

test('mobile hamburger toggles the sidebar drawer', async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 })
  await page.goto('/')

  const drawerToggle = page.locator('#main-drawer')
  await expect(drawerToggle).not.toBeChecked()

  await page.getByRole('button', { name: 'เปิดเมนู' }).click()
  await expect(drawerToggle).toBeChecked()
})
