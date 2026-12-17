import { test, expect } from '@playwright/test'

const username = process.env.E2E_ADMIN_USERNAME
const password = process.env.E2E_ADMIN_PASSWORD

/**
 * เมนูย่อยของตั้งค่าโชว์ตาม role ของบัญชีที่ใช้เทส และแต่ละหน้าถูก SettingsGuard คุมอยู่
 * เทสจึงยืนยันว่า "เข้าถึงได้ หรือเห็นข้อความไม่มีสิทธิ์" แทนการผูกกับ role ใด role หนึ่ง
 */
const SUB_PAGES: { path: string; heading: string | RegExp }[] = [
  { path: '/settings/users', heading: 'รายการผู้ใช้งานทั้งหมด' },
  { path: '/settings/tenants', heading: /^รายการ(?!ผู้ใช้).+ทั้งหมด$/ },
  { path: '/settings/devices', heading: 'ทะเบียนอุปกรณ์' },
]

test.describe('settings', () => {
  test.skip(
    !username || !password,
    'ต้องตั้งค่า E2E_ADMIN_USERNAME / E2E_ADMIN_PASSWORD ก่อนรันเทสนี้',
  )

  // project นี้ใช้ storageState จาก auth.setup จึง login อยู่แล้ว
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('redirects the settings root to the account page', async ({ page }) => {
    await page.goto('/settings')
    await expect(page).toHaveURL('/settings/account')

    await expect(
      page.getByRole('heading', { name: 'บัญชีผู้ใช้' }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'เปลี่ยนรหัสผ่าน' }),
    ).toBeVisible()
  })

  test('expands the settings submenu and navigates to my account', async ({
    page,
  }) => {
    await page.getByText('ตั้งค่า', { exact: true }).click()

    const accountLink = page.getByRole('link', { name: 'บัญชีของฉัน' })
    await expect(accountLink).toBeVisible()
    await accountLink.click()

    await expect(page).toHaveURL('/settings/account')
    await expect(accountLink).toHaveAttribute('aria-current', 'page')
  })

  for (const subPage of SUB_PAGES) {
    test(`${subPage.path} renders its content or a permission notice`, async ({
      page,
    }) => {
      await page.goto(subPage.path)

      await expect(
        page
          .getByRole('heading', { name: subPage.heading })
          .or(page.getByText('คุณไม่มีสิทธิ์เข้าถึงหน้านี้')),
      ).toBeVisible()
    })
  }
})
