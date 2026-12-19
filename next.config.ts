import type { NextConfig } from 'next'

import packageJson from './package.json'

/**
 * เลขเวอร์ชันที่โชว์บน UI มาจาก git tag — CI ส่ง `git describe --tags --always` มาเป็น APP_VERSION
 *   v0.2.0            → 0.2.0            (build ตรง tag)
 *   v0.2.0-3-g1286735 → 0.2.0-3-g1286735 (หลัง tag 3 commit)
 *   1286735           → <package.json>+1286735 (ยังไม่มี tag เลย)
 * ไม่มี APP_VERSION (dev ในเครื่อง) ใช้ version ใน package.json
 */
function appVersion(): string {
  const described = (process.env.APP_VERSION ?? '').trim()
  if (!described) return packageJson.version
  if (/^[0-9a-f]{7,40}$/.test(described)) {
    return `${packageJson.version}+${described.slice(0, 7)}`
  }
  return described.replace(/^v/, '')
}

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
    NEXT_PUBLIC_APP_VERSION: appVersion(),
  },
}

export default nextConfig
