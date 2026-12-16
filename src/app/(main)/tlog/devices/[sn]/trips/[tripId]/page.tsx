import { TlogTripView } from '@/components/features/tlog/TlogTripView'

export default async function TlogTripPage({
  params,
}: {
  params: Promise<{ sn: string; tripId: string }>
}) {
  const { sn, tripId } = await params
  return <TlogTripView sn={decodeURIComponent(sn)} tripId={tripId} />
}
