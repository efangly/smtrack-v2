import type { Device } from '@/lib/api/devices'
import type { LegacyDevice } from '@/lib/api/legacy/devices'
import { formatLegacyDateTime, legacyInstant } from '@/lib/api/legacy/time'
import type { McoldDevice } from '@/lib/api/mcold/schemas'
import { mcoldConnectivity } from '@/lib/api/mcold/status'
import { formatDateTime } from '@/lib/utils'

import {
  deviceKey,
  legacyDevicePath,
  mcoldDevicePath,
  smtrackDevicePath,
  type DeviceSummary,
} from '.'

export interface OverviewDevice extends DeviceSummary {
  path: string
  /** ข้อความที่ค้นได้ (ตัวพิมพ์เล็ก) — ชื่อกับ serial ไม่ใช่ uuid ภายใน */
  searchText: string
  /** เวลาของข้อมูลที่จัดรูปแล้ว — แต่ละระบบใช้ formatter ของตัวเอง */
  lastSeenLabel: string | null
}

// `GET /log/devices` ไม่มีอุณหภูมิ หน้าเว็บดึง telemetry ล่าสุดเฉพาะแถวที่แสดง
export function fromSmtrack(device: Device): OverviewDevice {
  return {
    key: deviceKey('smtrack', device.id),
    product: 'smtrack',
    id: device.id,
    name: device.name || device.staticName,
    tenantId: device.tenantId ?? '',
    departmentId: device.departmentId,
    currentTemp: null,
    lastSeenAt: null,
    lastSeenLabel: null,
    connectivity: device.online ? 'live' : 'lost',
    alarm: 'unknown',
    path: smtrackDevicePath(device.staticName),
    searchText:
      `${device.name ?? ''} ${device.staticName} ${device.serial ?? ''}`.toLowerCase(),
  }
}

export function fromLegacy(device: LegacyDevice): OverviewDevice {
  const log = device.log[0]
  // เกณฑ์ 0/0 = ยังไม่ได้ตั้ง
  const hasLimits = device.maxTemp > device.minTemp
  return {
    key: deviceKey('legacy', device.sn),
    product: 'legacy',
    id: device.sn,
    name: device.name || device.sn,
    tenantId: device.hospital,
    departmentId: device.ward,
    currentTemp: log?.tempValue ?? null,
    lastSeenAt: log ? legacyInstant(log.createdAt) : null,
    lastSeenLabel: log ? formatLegacyDateTime(log.createdAt) : null,
    connectivity:
      device.online === null || device.online === undefined
        ? 'unknown'
        : device.online
          ? 'live'
          : 'lost',
    alarm:
      !log || !hasLimits
        ? 'unknown'
        : log.tempValue > device.maxTemp || log.tempValue < device.minTemp
          ? 'active'
          : 'none',
    path: legacyDevicePath(device.sn),
    searchText: `${device.name} ${device.sn}`.toLowerCase(),
  }
}

export function fromMcold(
  device: McoldDevice,
  now = Date.now(),
): OverviewDevice {
  const status = device.last_status
  const temp = status?.temp
  return {
    key: deviceKey('mcold', device.sn),
    product: 'mcold',
    id: device.sn,
    name: device.name || device.sn,
    tenantId: device.tenant_id,
    departmentId: device.department_id,
    currentTemp: temp?.ok ? temp.c : null,
    lastSeenAt: device.last_seen_at ? new Date(device.last_seen_at) : null,
    lastSeenLabel: device.last_seen_at
      ? formatDateTime(device.last_seen_at)
      : null,
    connectivity: mcoldConnectivity(device.last_seen_at, now),
    // alarm สดมีเฉพาะระหว่าง trip
    alarm: !status
      ? 'unknown'
      : status.trip?.active && status.trip.alarms?.length
        ? 'active'
        : 'none',
    path: mcoldDevicePath(device.sn),
    searchText: `${device.name} ${device.sn}`.toLowerCase(),
  }
}

export function needsAttention(device: DeviceSummary): boolean {
  return device.connectivity === 'lost' || device.alarm === 'active'
}

/** ผิดปกติขึ้นก่อน แล้วเรียงตามชื่อ */
export function sortOverview(devices: OverviewDevice[]): OverviewDevice[] {
  return [...devices].sort(
    (a, b) =>
      Number(needsAttention(b)) - Number(needsAttention(a)) ||
      a.name.localeCompare(b.name, 'th'),
  )
}
