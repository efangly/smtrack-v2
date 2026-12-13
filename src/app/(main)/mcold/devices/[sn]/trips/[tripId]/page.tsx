import { McoldTripView } from '@/components/features/mcold/McoldTripView'

export default async function McoldTripPage({
  params,
}: {
  params: Promise<{ sn: string; tripId: string }>
}) {
  const { sn, tripId } = await params
  return <McoldTripView sn={decodeURIComponent(sn)} tripId={tripId} />
}
