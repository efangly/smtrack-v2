'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'

import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { Pagination } from '@/components/ui/Pagination'
import { useCanManageMcold } from '@/hooks/useCanManageMcold'
import { useDeleteMcoldDevice } from '@/hooks/useMcoldManage'
import {
  useMcoldDevice,
  useMcoldEvents,
  useMcoldTrips,
} from '@/hooks/useMcoldQueries'
import { useTenants } from '@/hooks/useTenants'
import { tenantLabel } from '@/lib/api/tenants'
import { ApiError } from '@/lib/apiClient'
import { mcoldTripPath } from '@/lib/products'
import { formatDateTime } from '@/lib/utils'

import { McoldConfigCard } from './McoldConfigCard'
import {
  McoldDeviceFormDialog,
  type McoldDeviceFormDialogHandle,
} from './McoldDeviceFormDialog'
import { McoldOtaCard } from './McoldOtaCard'
import { McoldConnectivityBadge, McoldTemperature } from './McoldReading'

const TRIPS_PER_PAGE = 10
const EVENTS_SHOWN = 20

export const EVENT_LABELS: Record<string, string> = {
  ALARM_HIGH: 'อุณหภูมิสูงเกินเกณฑ์',
  ALARM_LOW: 'อุณหภูมิต่ำกว่าเกณฑ์',
  ALARM_PROBE: 'หัววัดผิดปกติ',
  BATTERY_LOW: 'แบตเตอรี่ต่ำ',
  ALARM_CLEAR: 'กลับสู่ปกติ',
  ALARM_ACK: 'รับทราบแจ้งเตือน',
  PROBE_FAULT: 'หัววัดเสีย',
  PROBE_OK: 'หัววัดกลับมาปกติ',
  DATA_LOST: 'ข้อมูลสูญหาย',
  SHOCK: 'แรงกระแทก',
  TRIP_START: 'เริ่ม trip',
  TRIP_STOP: 'จบ trip',
}

/** trip_date เป็น `YYYYMMDD` และ `00000000` = อุปกรณ์ไม่รู้เวลา */
export function tripTitle(date: string, number: number): string {
  const day =
    date === '00000000'
      ? 'ไม่ทราบวันที่'
      : `${date.slice(6, 8)}/${date.slice(4, 6)}/${date.slice(0, 4)}`
  return `${day} ครั้งที่ ${number}`
}

export function McoldDeviceDetail({ sn }: { sn: string }) {
  const { data: device, isLoading, error } = useMcoldDevice(sn)
  const [page, setPage] = useState(1)
  const trips = useMcoldTrips(sn, TRIPS_PER_PAGE, (page - 1) * TRIPS_PER_PAGE)
  const events = useMcoldEvents(sn)
  const { departmentById, tenantById } = useTenants()
  const canManage = useCanManageMcold()
  const remove = useDeleteMcoldDevice()
  const router = useRouter()
  const formRef = useRef<McoldDeviceFormDialogHandle>(null)
  const confirmRef = useRef<ConfirmDialogHandle>(null)

  if (isLoading) return <span className="loading loading-spinner loading-lg" />
  if (!device) {
    const notFound = error instanceof ApiError && error.statusCode === 404
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <h2 className="text-xl font-semibold">
          {notFound ? 'ไม่พบอุปกรณ์นี้' : 'ไม่สามารถโหลดข้อมูลอุปกรณ์ได้'}
        </h2>
        <Link href="/mcold/devices" className="btn btn-primary">
          กลับไปรายการอุปกรณ์
        </Link>
      </div>
    )
  }

  const status = device.last_status
  const trip = status?.trip
  const tenant = tenantById.get(device.tenant_id)
  const rows: [string, ReactNode][] = [
    ['อุณหภูมิล่าสุด', <McoldTemperature key="temp" device={device} />],
    [
      'ติดต่อล่าสุด',
      device.last_seen_at ? formatDateTime(device.last_seen_at) : '—',
    ],
    ['แบตเตอรี่', status?.power ? `${status.power.soc}%` : '—'],
    [
      'สัญญาณ Wi-Fi',
      status?.net?.rssi !== undefined ? `${status.net.rssi} dBm` : '—',
    ],
    ['เฟิร์มแวร์', device.fw_ver || '—'],
    ['สถานที่', device.location || '—'],
    [
      tenantLabel(tenant, 'department'),
      departmentById.get(device.department_id)?.name ?? '-',
    ],
    ['Serial', device.sn],
  ]

  const recent = [...(events.data ?? [])].reverse().slice(0, EVENTS_SHOWN)

  return (
    <div className="flex flex-col gap-6">
      <Card
        title={device.name || device.sn}
        action={
          <div className="flex items-center gap-2">
            <McoldConnectivityBadge device={device} />
            {canManage && (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => formRef.current?.open(device)}
                >
                  แก้ไข
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-error btn-outline"
                  disabled={remove.isPending}
                  onClick={() => confirmRef.current?.showModal()}
                >
                  ลบ
                </button>
              </>
            )}
          </div>
        }
      >
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-base-content/60">{label}</dt>
              <dd className="font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {trip?.active && (
        <Card
          title="Trip ที่กำลังบันทึก"
          description="กราฟและประวัติจะมาเมื่อ trip จบ ค่าด้านล่างเป็นสถานะล่าสุดจากอุปกรณ์"
        >
          <p className="text-sm">
            บันทึกแล้ว {trip.samples ?? '—'} จุด · ต่ำสุด {trip.min ?? '—'}°C ·
            สูงสุด {trip.max ?? '—'}°C
            {trip.alarms && trip.alarms.length > 0 && (
              <span className="ml-2 text-error">
                แจ้งเตือน: {trip.alarms.join(', ')}
              </span>
            )}
          </p>
        </Card>
      )}

      <McoldConfigCard sn={device.sn} tripActive={!!trip?.active} />
      {canManage && (
        <>
          <McoldOtaCard sn={device.sn} currentVersion={device.fw_ver} />
          <McoldDeviceFormDialog ref={formRef} />
          <ConfirmDialog
            ref={confirmRef}
            title="ยืนยันลบอุปกรณ์"
            description={`ลบ ${device.sn} ข้อมูล trip จะดูไม่ได้ และข้อมูลที่อุปกรณ์ส่งมาหลังจากนี้จะไม่ถูกรับ`}
            confirmLabel="ลบ"
            onConfirm={() =>
              remove.mutate(device.sn, {
                onSuccess: () => router.push('/mcold/devices'),
              })
            }
          />
        </>
      )}

      <Card title="ประวัติ trip">
        {trips.isLoading ? (
          <span className="loading loading-spinner loading-md" />
        ) : !trips.data ? (
          <p className="text-error">ไม่สามารถโหลด trip ได้</p>
        ) : trips.data.length === 0 && page === 1 ? (
          <p className="text-base-content/60">ยังไม่มี trip</p>
        ) : (
          <div className="scrollbar-slim overflow-x-auto">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <th>Trip</th>
                  <th>เริ่ม</th>
                  <th>จบ</th>
                  <th>ต่ำสุด / สูงสุด</th>
                  <th>แจ้งเตือน</th>
                </tr>
              </thead>
              <tbody>
                {trips.data.map((item) => (
                  <tr key={item.trip_id}>
                    <td className="whitespace-nowrap">
                      <Link
                        href={mcoldTripPath(device.sn, item.trip_id)}
                        className="link link-primary"
                      >
                        {tripTitle(item.trip_date, item.trip_number)}
                      </Link>
                      {!item.complete && (
                        <span className="ml-2 text-xs text-warning">
                          กำลังอัปโหลด
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {item.started_at ? formatDateTime(item.started_at) : '—'}
                    </td>
                    <td className="whitespace-nowrap">
                      {item.ended_at ? formatDateTime(item.ended_at) : '—'}
                    </td>
                    <td className="tabular-nums">
                      {item.min_temp ?? '—'} / {item.max_temp ?? '—'}
                    </td>
                    <td className={item.alarms > 0 ? 'text-error' : ''}>
                      {item.alarms}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          limit={TRIPS_PER_PAGE}
          hasNextPage={(trips.data?.length ?? 0) === TRIPS_PER_PAGE}
          onPageChange={setPage}
        />
      </Card>

      <Card
        title="เหตุการณ์แจ้งเตือนของเครื่องนี้"
        description="มาถึงหลัง trip จบ ไม่ใช่การแจ้งเตือนสด"
      >
        {events.isLoading ? (
          <span className="loading loading-spinner loading-md" />
        ) : events.isError ? (
          <p className="text-error">ไม่สามารถโหลดเหตุการณ์ได้</p>
        ) : recent.length === 0 ? (
          <p className="text-base-content/60">ไม่มีเหตุการณ์</p>
        ) : (
          <div className="scrollbar-slim overflow-x-auto">
            <table className="table table-zebra table-sm">
              <thead>
                <tr>
                  <th>เวลา</th>
                  <th>เหตุการณ์</th>
                  <th>อุณหภูมิ</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((event) => (
                  <tr key={`${event.trip_id}-${event.seq}`}>
                    <td className="whitespace-nowrap">
                      {event.timestamp
                        ? formatDateTime(event.timestamp)
                        : 'ไม่ทราบเวลา'}
                    </td>
                    <td>
                      <Link
                        href={mcoldTripPath(device.sn, event.trip_id)}
                        className="link"
                      >
                        {EVENT_LABELS[event.event] ?? event.event}
                      </Link>
                    </td>
                    <td className="tabular-nums">
                      {event.temp === null ? '—' : `${event.temp}°C`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
