'use client'

import { Pencil, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'

import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { Pagination } from '@/components/ui/Pagination'
import { useCanManageTlog } from '@/hooks/useCanManageTlog'
import { useDeleteTlogDevice } from '@/hooks/useTlogManage'
import {
  useTlogDevice,
  useTlogEvents,
  useTlogTrips,
} from '@/hooks/useTlogQueries'
import { useTenants, useTenantWords } from '@/hooks/useTenants'
import { ApiError } from '@/lib/apiClient'
import { tlogTripPath } from '@/lib/products'
import { formatDateTime } from '@/lib/utils'

import {
  TlogDeviceFormDialog,
  type TlogDeviceFormDialogHandle,
} from './TlogDeviceFormDialog'
import { TlogConnectivityBadge, TlogTemperature } from './TlogReading'
import { TlogSettingsDialog } from './TlogSettingsDialog'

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

export function TlogDeviceDetail({ sn }: { sn: string }) {
  const { data: device, isLoading, error } = useTlogDevice(sn)
  const [page, setPage] = useState(1)
  const trips = useTlogTrips(sn, TRIPS_PER_PAGE, (page - 1) * TRIPS_PER_PAGE)
  const events = useTlogEvents(sn)
  const { departmentById, tenantById } = useTenants()
  const { departmentWord } = useTenantWords(
    tenantById.get(device?.tenant_id ?? ''),
  )
  const canManage = useCanManageTlog()
  const remove = useDeleteTlogDevice()
  const router = useRouter()
  const formRef = useRef<TlogDeviceFormDialogHandle>(null)
  const confirmRef = useRef<ConfirmDialogHandle>(null)

  if (isLoading) return <span className="loading loading-spinner loading-lg" />
  if (!device) {
    const notFound = error instanceof ApiError && error.statusCode === 404
    return (
      <div className="flex flex-col items-center gap-4 p-8">
        <h2 className="text-xl font-semibold">
          {notFound ? 'ไม่พบอุปกรณ์นี้' : 'ไม่สามารถโหลดข้อมูลอุปกรณ์ได้'}
        </h2>
        <Link href="/tlog/devices" className="btn btn-primary">
          กลับไปรายการอุปกรณ์
        </Link>
      </div>
    )
  }

  const status = device.last_status
  const trip = status?.trip
  const rows: [string, ReactNode][] = [
    ['อุณหภูมิล่าสุด', <TlogTemperature key="temp" device={device} />],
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
    [departmentWord, departmentById.get(device.department_id)?.name ?? '-'],
    ['Serial', device.sn],
  ]

  const recent = [...(events.data ?? [])].reverse().slice(0, EVENTS_SHOWN)

  return (
    <div className="flex flex-col gap-6">
      <Card
        title={device.name || device.sn}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <TlogConnectivityBadge device={device} />
            <TlogSettingsDialog
              sn={device.sn}
              currentVersion={device.fw_ver}
              tripActive={!!trip?.active}
            />
            {canManage && (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => formRef.current?.open(device)}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  แก้ไข
                </button>
                <button
                  type="button"
                  className="btn btn-sm text-error"
                  disabled={remove.isPending}
                  onClick={() => confirmRef.current?.showModal()}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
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
              <dt className="text-sm text-base-content/60">{label}</dt>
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

      {canManage && (
        <>
          <TlogDeviceFormDialog ref={formRef} />
          <ConfirmDialog
            ref={confirmRef}
            title="ยืนยันลบอุปกรณ์"
            description={`ลบ ${device.sn} ข้อมูล trip จะดูไม่ได้ และข้อมูลที่อุปกรณ์ส่งมาหลังจากนี้จะไม่ถูกรับ`}
            confirmLabel="ลบ"
            onConfirm={() =>
              remove.mutate(device.sn, {
                onSuccess: () => router.push('/tlog/devices'),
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
            <table className="table table-zebra">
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
                        href={tlogTripPath(device.sn, item.trip_id)}
                        className="link link-primary"
                      >
                        {tripTitle(item.trip_date, item.trip_number)}
                      </Link>
                      {!item.complete && (
                        <span className="ml-2 text-sm text-warning">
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
            <table className="table table-zebra">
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
                        href={tlogTripPath(device.sn, event.trip_id)}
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
