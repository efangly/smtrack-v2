import type { Metadata } from 'next'

import { LegacyAlertHistory } from '@/components/features/legacy/LegacyAlertHistory'

export const metadata: Metadata = {
  title: 'ประวัติแจ้งเตือนรุ่นเดิม | SMtrack',
}

export default function LegacyNotificationsPage() {
  return <LegacyAlertHistory />
}
