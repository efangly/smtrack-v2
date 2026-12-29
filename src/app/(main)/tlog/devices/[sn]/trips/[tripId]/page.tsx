import { TlogTripView } from '@/components/features/tlog/TlogTripView'

export default async function TlogTripPage({
  params,
}: {
  params: Promise<{ tripId: string }>
}) {
  const { tripId } = await params
  return <TlogTripView tripId={tripId} />
}
