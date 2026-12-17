import type { Metadata } from 'next'
import { ProductGuard } from '@/components/features/auth/ProductGuard'
import { notFound } from 'next/navigation'

import { TlogFirmwareList } from '@/components/features/tlog/TlogFirmwareList'
import { SettingsGuard } from '@/components/features/settings/SettingsGuard'
import { isProductEnabled } from '@/lib/products'

export const metadata: Metadata = { title: 'เฟิร์มแวร์ tlog | SMtrack' }

export default function TlogFirmwarePage() {
  if (!isProductEnabled('tlog')) notFound()
  return (
    <ProductGuard product="tlog">
      <SettingsGuard permission="firmware">
        <TlogFirmwareList />
      </SettingsGuard>
    </ProductGuard>
  )
}
