import { LegacyDeviceDetail } from '@/components/features/legacy/LegacyDeviceDetail'

export default async function LegacyDevicePage({
  params,
}: {
  params: Promise<{ sn: string }>
}) {
  // Next ไม่ decode ให้ — sn บางเครื่องมีช่องว่าง
  const { sn } = await params
  return <LegacyDeviceDetail sn={decodeURIComponent(sn)} />
}
