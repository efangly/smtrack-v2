'use client'

import { useRef, useState } from 'react'

import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import {
  useMcoldFirmwares,
  useMcoldOta,
  useStartMcoldOta,
} from '@/hooks/useMcoldManage'
import { formatDateTime } from '@/lib/utils'

export const OTA_STATE_LABELS: Record<string, string> = {
  pending: 'รออุปกรณ์',
  downloading: 'กำลังดาวน์โหลด',
  rebooting: 'กำลังรีสตาร์ต',
  ok: 'สำเร็จ',
  failed: 'ไม่สำเร็จ',
  deferred: 'เลื่อนไว้ (มี trip หรือแบตต่ำ) อุปกรณ์จะลองเอง',
  rolled_back: 'ย้อนกลับเวอร์ชันเดิม',
  skipped: 'ข้าม',
}

export function McoldOtaCard({
  sn,
  currentVersion,
}: {
  sn: string
  currentVersion: string
}) {
  const job = useMcoldOta(sn)
  const firmwares = useMcoldFirmwares()
  const start = useStartMcoldOta()
  const [selected, setSelected] = useState('')
  const confirmRef = useRef<ConfirmDialogHandle>(null)
  const firmware = firmwares.data?.find((item) => String(item.id) === selected)

  return (
    <Card
      title="อัปเดตเฟิร์มแวร์ (OTA)"
      description={`เวอร์ชันปัจจุบัน: ${currentVersion || 'ไม่ทราบ'}`}
    >
      {job.data && (
        <div className="flex flex-col gap-1 text-sm">
          <p>
            งานล่าสุด {job.data.version}:{' '}
            <span className="font-medium">
              {OTA_STATE_LABELS[job.data.state] ?? job.data.state}
            </span>
            {job.data.reason ? ` — ${job.data.reason}` : ''}
            <span className="ml-2 text-xs text-base-content/60">
              {formatDateTime(job.data.updated_at)}
            </span>
          </p>
          <progress
            className="progress progress-primary w-full sm:max-w-sm"
            aria-label="ความคืบหน้า OTA"
            value={job.data.pct}
            max={100}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="select select-sm select-bordered w-auto"
          aria-label="เลือกเฟิร์มแวร์"
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          <option value="">เลือกเฟิร์มแวร์</option>
          {firmwares.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.version} ({item.filename})
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={!firmware || start.isPending}
          onClick={() => confirmRef.current?.showModal()}
        >
          สั่งอัปเดต
        </button>
      </div>
      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันอัปเดตเฟิร์มแวร์"
        description={`สั่ง ${sn} อัปเดตเป็น ${firmware?.version ?? ''} (${firmware?.filename ?? ''}) งานเดิมที่ค้างอยู่จะถูกแทนที่`}
        confirmLabel="สั่งอัปเดต"
        onConfirm={() => {
          if (firmware) start.mutate({ sn, firmwareId: firmware.id })
        }}
      />
    </Card>
  )
}
