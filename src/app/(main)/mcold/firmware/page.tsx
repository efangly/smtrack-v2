import type { Metadata } from 'next'

import { McoldFirmwareList } from '@/components/features/mcold/McoldFirmwareList'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'

export const metadata: Metadata = { title: 'เฟิร์มแวร์ mCOLD | SMtrack' }

export default function McoldFirmwarePage() {
  return (
    <SettingsGuard permission="mcold">
      <McoldFirmwareList />
    </SettingsGuard>
  )
}
