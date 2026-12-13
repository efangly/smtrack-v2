import type { Metadata } from 'next'

import { LegacyArchive } from '@/components/features/legacy/LegacyArchive'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'

export const metadata: Metadata = { title: 'Archive รุ่นเดิม | SMtrack' }

export default function LegacyBackupPage() {
  return (
    <SettingsGuard permission="backup">
      <LegacyArchive />
    </SettingsGuard>
  )
}
