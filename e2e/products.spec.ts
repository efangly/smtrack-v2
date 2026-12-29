import { test, expect, type Page } from '@playwright/test'

/**
 * flow หลักของหน้าหลายระบบ — legacy และ tlog ตอบด้วยข้อมูลจำลองใน browser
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

const tlogDevice = {
  sn: 'TLOG-E2E',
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

const tripRecord = (seq: number, event: string, latitude: number | null) => ({
  trip_id: 't1',
  seq,
  timestamp: now.toISOString(),
  event,
  temp: 4.5,
  tempmin: 2,
  tempmax: 8,
  alarm: '',
  gnssstate: latitude === null ? 'none' : 'fix',
  latitude,
  longitude: latitude === null ? null : 100.5 + seq / 100,
})

const tripRecords: Record<string, ReturnType<typeof tripRecord>[]> = {
  t1: [
    tripRecord(0, 'TRIP_START', 13.7),
    tripRecord(1, 'ALARM_HIGH', 13.71),
    tripRecord(2, 'TRIP_STOP', 13.72),
  ],
  t2: [tripRecord(0, 'TRIP_START', null)],
}

// PNG 1x1 แทน tile — e2e ต้องไม่ยิง OpenStreetMap จริง
const TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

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

  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: TILE }),
  )

  await page.route('**/api/tlog/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace(
      '/api/tlog',
      '',
    )
    if (path === '/stream') {
      const frame = {
        sn: tlogDevice.sn,
        time: now.toISOString(),
        payload: { trip_id: 't1', seq: 1, event: 'ALARM_HIGH', temp: 9.1 },
      }
      return route.fulfill({
        contentType: 'text/event-stream',
        body: `event: alarm\ndata: ${JSON.stringify(frame)}\n\n`,
      })
    }
    if (path === '/devices') return route.fulfill({ json: [tlogDevice] })
    if (path === `/devices/${tlogDevice.sn}`) {
      return route.fulfill({ json: tlogDevice })
    }
    const trip = path.match(/^\/trips\/([^/]+)(\/records)?$/)
    if (trip) {
      const [, id, records] = trip
      if (records) {
        const offset = Number(
          new URL(route.request().url()).searchParams.get('offset') ?? 0,
        )
        return route.fulfill({ json: offset ? [] : tripRecords[id] })
      }
      return route.fulfill({
        json: {
          trip_id: id,
          sn: tlogDevice.sn,
          trip_date: '20261228',
          trip_number: 1,
          complete: true,
          acked_upto: 2,
          last_seq: 2,
          started_at: now.toISOString(),
          ended_at: now.toISOString(),
          min_temp: 4.5,
          max_temp: 4.5,
          alarms: 1,
        },
      })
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

  for (const system of ['SMtrack', 'SMtrack รุ่นเดิม', 'tlog']) {
    await expect(
      page.getByRole('region', { name: system, exact: true }),
    ).toBeVisible()
  }

  await page.getByLabel('ค้นหาอุปกรณ์ทุกระบบ').fill('-E2E')
  const table = page.getByRole('table')
  await expect(table.getByRole('row')).toHaveCount(3)
  await expect(table.getByText('9.50°C')).toBeVisible()
  await expect(table.getByText('4.50°C')).toBeVisible()

  await table.getByRole('link', { name: 'กล่องขนส่ง' }).click()
  await expect(page).toHaveURL('/tlog/devices/TLOG-E2E')
  await page.getByRole('button', { name: 'ตั้งค่าอุปกรณ์' }).click()
  await expect(page.getByText('อุปกรณ์ยังไม่เคยส่งค่าตั้ง')).toBeVisible()
})

test('one system failing does not take the overview down', async ({ page }) => {
  await mockProducts(page, { legacyDown: true })
  await page.goto('/')

  await expect(page.getByText('ข้อมูลไม่ครบ')).toBeVisible({ timeout: 20_000 })
  await page.getByLabel('ค้นหาอุปกรณ์ทุกระบบ').fill('-E2E')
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

test('legacy device page goes back through the breadcrumb', async ({ page }) => {
  await mockProducts(page)
  await page.goto('/legacy/devices')
  await page.getByRole('link', { name: 'LEGACY-E2E' }).click()

  const breadcrumb = page.getByRole('navigation', { name: 'breadcrumb' })
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    'LEGACY-E2E',
  )
  await breadcrumb.getByRole('link', { name: 'อุปกรณ์รุ่นเดิม' }).click()
  await expect(page).toHaveURL('/legacy/devices')
})

test('tlog trip shows its route on a map', async ({ page }) => {
  await mockProducts(page)
  await page.goto(`/tlog/devices/${tlogDevice.sn}/trips/t1`)

  // สามตำแหน่งบนเส้นทาง เรียงเลขตามลำดับการเดินทาง
  await expect(page.locator('.tlog-stop')).toHaveText(['1', '2', '3'])
  await page.getByRole('button', { name: 'ดูแผนที่เต็มจอ' }).click()
  const dialog = page.getByRole('dialog', { name: 'แผนที่เส้นทาง' })
  await expect(dialog.locator('.tlog-stop')).toHaveCount(3)
  await dialog.getByRole('button', { name: 'ปิด' }).click()
  await expect(dialog).toBeHidden()
})

test('tlog trip goes back through the breadcrumb', async ({ page }) => {
  await mockProducts(page)
  await page.goto(`/tlog/devices/${tlogDevice.sn}/trips/t1`)

  const breadcrumb = page.getByRole('navigation', { name: 'breadcrumb' })
  await breadcrumb.getByRole('link', { name: tlogDevice.sn }).click()
  await expect(page).toHaveURL(`/tlog/devices/${tlogDevice.sn}`)
  await breadcrumb.getByRole('link', { name: 'อุปกรณ์ tlog' }).click()
  await expect(page).toHaveURL('/tlog/devices')
  await expect(page.getByText('เชื่อมต่อสด')).toHaveCount(0)
})

test('tlog trip without positions has no map', async ({ page }) => {
  await mockProducts(page)
  await page.goto(`/tlog/devices/${tlogDevice.sn}/trips/t2`)

  await expect(page.getByRole('button', { name: 'ดูตาราง' })).toBeVisible()
  await expect(page.locator('.leaflet-container')).toHaveCount(0)
})
