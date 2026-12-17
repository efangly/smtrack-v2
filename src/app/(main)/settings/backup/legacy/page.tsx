import type { Metadata } from 'next'
import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { notFound } from 'next/navigation'

import { LegacyArchive } from '@/components/features/legacy/LegacyArchive'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'
import { isProductEnabled } from '@/lib/products'

export const metadata: Metadata = { title: 'Archive รุ่นเดิม | SMtrack' }

export default function LegacyBackupPage() {
  if (!isProductEnabled('legacy')) notFound()
  return (
    <ProductGuard product="legacy">
      <SettingsGuard permission="backup">
        <LegacyArchive />
      </SettingsGuard>
    </ProductGuard>
  )
}
