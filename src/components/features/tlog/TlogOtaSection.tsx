'use client'

import { useRef, useState } from 'react'

import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import {
  useClearTlogHotfix,
  useTlogFirmwares,
  useTlogOta,
  useStartTlogOta,
} from '@/hooks/useTlogManage'
import { firmwaresFor } from '@/lib/api/tlog/firmware'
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

export function TlogOtaSection({
  sn,
  currentVersion,
}: {
  sn: string
  currentVersion: string
}) {
  const job = useTlogOta(sn)
  const firmwares = useTlogFirmwares()
  const start = useStartTlogOta()
  const [selected, setSelected] = useState('')
  const confirmRef = useRef<ConfirmDialogHandle>(null)
  const options = firmwaresFor(sn, firmwares.data ?? [])
  const firmware = options.find((item) => String(item.id) === selected)
  const hotfix = options.find((item) => item.sn)
  const clearHotfix = useClearTlogHotfix()
  const clearRef = useRef<ConfirmDialogHandle>(null)

  return (
    <div className="flex flex-col gap-3 border-t border-base-300 pt-4">
      <div>
        <h3 className="text-sm font-semibold">อัปเดตเฟิร์มแวร์ (OTA)</h3>
        <p className="text-sm text-base-content/60">
          เวอร์ชันปัจจุบัน: {currentVersion || 'ไม่ทราบ'}
        </p>
      </div>
      {job.data && (
        <div className="flex flex-col gap-1 text-sm">
          <p>
            งานล่าสุด {job.data.version}:{' '}
            <span className="font-medium">
              {OTA_STATE_LABELS[job.data.state] ?? job.data.state}
            </span>
            {job.data.reason ? ` — ${job.data.reason}` : ''}
            <span className="ml-2 text-sm text-base-content/60">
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
          className="select select-bordered w-auto"
          aria-label="เลือกเฟิร์มแวร์"
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          <option value="">เลือกเฟิร์มแวร์</option>
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.version} ({item.filename}){item.sn ? ' · hotfix' : ''}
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
        {hotfix && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={clearHotfix.isPending}
            onClick={() => clearRef.current?.showModal()}
          >
            ยกเลิก hotfix
          </button>
        )}
      </div>
      <ConfirmDialog
        ref={clearRef}
        title="ยืนยันยกเลิก hotfix"
        description={`${sn} จะกลับไปใช้รุ่นทั่วไปแทน hotfix ${hotfix?.version ?? ''}`}
        confirmLabel="ยกเลิก hotfix"
        onConfirm={() => clearHotfix.mutate(sn)}
      />
      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันอัปเดตเฟิร์มแวร์"
        description={`สั่ง ${sn} อัปเดตเป็น ${firmware?.version ?? ''} (${firmware?.filename ?? ''}) งานเดิมที่ค้างอยู่จะถูกแทนที่`}
        confirmLabel="สั่งอัปเดต"
        onConfirm={() => {
          if (firmware) start.mutate({ sn, firmwareId: firmware.id })
        }}
      />
    </div>
  )
}
