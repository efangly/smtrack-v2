import type { Metadata } from 'next'

import { TlogFirmwareList } from '@/components/features/tlog/TlogFirmwareList'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'

export const metadata: Metadata = { title: 'เฟิร์มแวร์ tlog | SMtrack' }

export default function TlogFirmwarePage() {
  return (
    <SettingsGuard permission="tlog">
      <TlogFirmwareList />
    </SettingsGuard>
  )
}
