import { test, expect, type Page } from '@playwright/test'

/**
 * flow หลักของหน้าหลายระบบ — legacy และ mCOLD ตอบด้วยข้อมูลจำลองใน browser
 * ไม่แตะ server จริง (SMtrack ยังใช้ test API และอ่านอย่างเดียว)
 */
const now = new Date()
// legacy ส่งเวลาไทยที่ติดป้าย Z
const thaiNow = new Date(now.getTime() + 7 * 3_600_000).toISOString()

const legacyDevice = {
  id: 'legacy-1',
  sn: 'LEGACY-E2E',
  name: 'ตู้ยารุ่นเดิม',
  ward: 'w',
  hospital: 'h',
  minTemp: 2,
  maxTemp: 8,
  adjTemp: 0,
  record: 5,
  online: true,
  log: [
    {
      createdAt: thaiNow,
      tempValue: 9.5,
      door: false,
      plugin: true,
      internet: true,
    },
  ],
}

const mcoldDevice = {
  sn: 'MCOLD-E2E',
  tenant_id: 'h',
  department_id: 'w',
  name: 'กล่องขนส่ง',
  location: '',
  fw_ver: '1.0.0',
  online: false,
  last_online_at: null,
  last_seen_at: now.toISOString(),
  last_status: { temp: { ok: true, c: 4.5 }, trip: { active: false } },
}

async function mockProducts(page: Page, { legacyDown = false } = {}) {
  await page.route('http://legacy.test.invalid/**', (route) => {
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
    }
    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers })
    }
    const path = new URL(route.request().url()).pathname
    return route.fulfill({
      status: legacyDown ? 500 : 200,
      headers,
      json: {
        success: !legacyDown,
        message: legacyDown ? 'down' : 'ok',
        data: path.endsWith('/device')
          ? { total: 1, devices: [legacyDevice] }
          : [],
      },
    })
  })

  await page.route('**/api/mcold/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace(
      '/api/mcold',
      '',
    )
    if (path === '/stream') {
      const frame = {
        sn: mcoldDevice.sn,
        time: now.toISOString(),
        payload: { trip_id: 't1', seq: 1, event: 'ALARM_HIGH', temp: 9.1 },
      }
      return route.fulfill({
        contentType: 'text/event-stream',
        body: `event: alarm\ndata: ${JSON.stringify(frame)}\n\n`,
      })
    }
    if (path === '/devices') return route.fulfill({ json: [mcoldDevice] })
    if (path === `/devices/${mcoldDevice.sn}`) {
      return route.fulfill({ json: mcoldDevice })
    }
    if (path.endsWith('/config')) {
      return route.fulfill({ json: { server_rev: 0, settings: null } })
    }
    if (path.endsWith('/ota')) {
      return route.fulfill({ status: 404, json: { error: 'not found' } })
    }
    return route.fulfill({ json: [] })
  })
}

test('overview combines the systems and links to each device', async ({
  page,
}) => {
  await mockProducts(page)
  await page.goto('/')

  for (const system of ['SMtrack', 'SMtrack รุ่นเดิม', 'mCOLD']) {
    await expect(
      page.getByRole('region', { name: system, exact: true }),
    ).toBeVisible()
  }
  await expect(page.getByText('(หลัง trip จบ)')).toBeVisible()

  await page.getByLabel('ค้นหาอุปกรณ์ทุกระบบ').fill('E2E')
  const table = page.getByRole('table')
  await expect(table.getByRole('row')).toHaveCount(3)
  await expect(table.getByText('9.50°C')).toBeVisible()
  await expect(table.getByText('4.50°C')).toBeVisible()

  await table.getByRole('link', { name: 'กล่องขนส่ง' }).click()
  await expect(page).toHaveURL('/mcold/devices/MCOLD-E2E')
  await expect(page.getByText('อุปกรณ์ยังไม่เคยส่งค่าตั้ง')).toBeVisible()
})

test('one system failing does not take the overview down', async ({ page }) => {
  await mockProducts(page, { legacyDown: true })
  await page.goto('/')

  await expect(page.getByText('ข้อมูลไม่ครบ')).toBeVisible({ timeout: 20_000 })
  await page.getByLabel('ค้นหาอุปกรณ์ทุกระบบ').fill('E2E')
  await expect(
    page.getByRole('table').getByRole('link', { name: 'กล่องขนส่ง' }),
  ).toBeVisible()
})

test('legacy device list shows readings', async ({ page }) => {
  await mockProducts(page)
  await page.goto('/legacy/devices')

  await expect(page.getByRole('link', { name: 'LEGACY-E2E' })).toBeVisible()
  await expect(page.getByText('(สูงเกินเกณฑ์)')).toBeVisible()
})
