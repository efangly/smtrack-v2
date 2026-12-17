import { test, expect, type Page } from '@playwright/test'

/**
 * เมนูและหน้าตาม claim `products` — ใช้ token ปลอมและตอบทุก API ใน browser
 * จึงไม่ต้อง login และไม่แตะ server จริง
 */
const SYSTEM_LINKS = {
  smtrack: 'อุปกรณ์',
  legacy: 'อุปกรณ์รุ่นเดิม',
  tlog: 'อุปกรณ์ tlog',
}

function fakeToken(products: string[]) {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const payload = {
    id: 'u1',
    name: 'E2E',
    role: 'ADMIN',
    tier: 'ADMIN',
    tenantId: 't1',
    tenantKind: 'HOSPITAL',
    departmentIds: ['d1'],
    permissions: [],
    products,
    exp: Math.floor(Date.now() / 1000) + 3600,
  }
  return `${encode({ alg: 'none' })}.${encode(payload)}.x`
}

/** คืนรายการ path ที่ถูกเรียกไปนอก dev server หรือผ่าน proxy ของ tlog */
async function signIn(page: Page, products: string[]) {
  const token = fakeToken(products)
  await page
    .context()
    .addCookies([
      { name: 'smtrack.authToken', value: token, url: 'http://localhost:3100' },
    ])
  await page.addInitScript((value) => {
    localStorage.setItem('smtrack.authToken', value)
    localStorage.setItem('smtrack.refreshToken', value)
  }, token)

  const calls: string[] = []
  await page.route(
    (url) =>
      url.hostname !== 'localhost' || url.pathname.startsWith('/api/tlog'),
    (route) => {
      const url = new URL(route.request().url())
      calls.push(url.pathname)
      if (url.pathname.startsWith('/api/tlog')) {
        return route.fulfill({ json: [] })
      }
      const isLegacy = url.hostname === 'legacy.test.invalid'
      return route.fulfill({
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
        },
        json: {
          success: true,
          message: 'ok',
          data: isLegacy ? { total: 0, devices: [] } : [],
        },
      })
    },
  )
  return calls
}

for (const products of [
  ['tlog'],
  ['smtrack', 'legacy'],
  ['smtrack', 'legacy', 'tlog'],
]) {
  test(`menu shows only ${products.join(', ')}`, async ({ page }) => {
    await signIn(page, products)
    await page.goto('/')
    for (const [product, name] of Object.entries(SYSTEM_LINKS)) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveCount(
        products.includes(product) ? 1 : 0,
      )
    }
  })
}

test('a tlog-only tenant never calls the SMtrack API', async ({ page }) => {
  const calls = await signIn(page, ['tlog'])
  await page.goto('/')
  await expect(
    page.getByRole('region', { name: 'tlog', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'การแจ้งเตือน' })).toHaveCount(
    0,
  )

  await page.goto('/smtrack/devices')
  await expect(
    page.getByText('องค์กรของคุณไม่ได้เปิดใช้ระบบ SMtrack'),
  ).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(calls.some((path) => path.startsWith('/api/tlog'))).toBe(true)
  expect(calls.filter((path) => /^\/(log|legacy)(\/|$)/.test(path))).toEqual([])
})

test('a tenant without products sees why, and can open the account page', async ({
  page,
}) => {
  await signIn(page, [])
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'องค์กรยังไม่ได้เปิดใช้ระบบใด' }),
  ).toBeVisible()
  await page.goto('/settings/account')
  await expect(page).toHaveURL('/settings/account')
  await expect(page.getByText('ไม่ได้เปิดใช้ระบบ')).toHaveCount(0)
})
