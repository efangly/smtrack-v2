import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      testMatch: /(login|devices|tenant-products)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-authenticated',
      testIgnore: /(login|devices|tenant-products)\.spec\.ts|auth\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/user.json',
      },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3100',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    // e2e รันแบบเปิดครบทุกระบบ ส่วน legacy ชี้ host ปลอมแล้ว mock ในเทส
    // (เซิร์ฟเวอร์ dev ที่เปิดค้างไว้จะถูกใช้ซ้ำพร้อม env ของมันเอง — ปิดก่อนรัน)
    env: {
      NEXT_PUBLIC_ENABLED_PRODUCTS: 'smtrack,legacy,tlog',
      NEXT_PUBLIC_LEGACY_API_BASE_URL: 'http://legacy.test.invalid',
    },
  },
})
