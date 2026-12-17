import type { NextConfig } from 'next'

import packageJson from './package.json'

const nextConfig: NextConfig = {
  // จำเป็นสำหรับ Docker image แบบ standalone (ดู Dockerfile)
  output: 'standalone',
  // route เดิมก่อนแยกตามระบบ — ไม่ permanent เพราะเบราว์เซอร์จะจำไว้ตลอด
  async redirects() {
    return [
      {
        source: '/devices/:path*',
        destination: '/smtrack/devices/:path*',
        permanent: false,
      },
      {
        source: '/legacy/backup',
        destination: '/settings/backup/legacy',
        permanent: false,
      },
      {
        source: '/tlog/firmware',
        destination: '/settings/firmware/tlog',
        permanent: false,
      },
    ]
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
}

export default nextConfig
