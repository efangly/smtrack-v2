import { McoldDeviceDetail } from '@/components/features/mcold/McoldDeviceDetail'

export default async function McoldDevicePage({
  params,
}: {
  params: Promise<{ sn: string }>
}) {
  const { sn } = await params
  return <McoldDeviceDetail sn={decodeURIComponent(sn)} />
}
