import { TlogDeviceDetail } from '@/components/features/tlog/TlogDeviceDetail'

export default async function TlogDevicePage({
  params,
}: {
  params: Promise<{ sn: string }>
}) {
  const { sn } = await params
  return <TlogDeviceDetail sn={decodeURIComponent(sn)} />
}
