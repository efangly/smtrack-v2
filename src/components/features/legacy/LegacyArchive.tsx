'use client'

import { useRef, useState } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import {
  useExportLegacyMonth,
  useRemoveLegacyRestore,
  useRestoreLegacyMonth,
} from '@/hooks/useLegacyMutations'
import { useLegacyArchiveMonths } from '@/hooks/useLegacyQueries'
import { exportBlocker } from '@/lib/api/legacy/archive'
import {
  LEGACY_WRITES_DISABLED_MESSAGE,
  legacyWritesEnabled,
} from '@/lib/api/legacy/writes'
import { formatBytes } from '@/lib/utils'

type Action = 'export' | 'restore' | 'remove'

const CONFIRM: Record<
  Action,
  { title: string; label: string; description: (month: string) => string }
> = {
  export: {
    title: 'ยืนยัน Export',
    label: 'Export',
    description: (month) =>
      `export เดือน ${month} ขึ้น archive — ถ้าเก่ากว่าประมาณ 60 วัน ข้อมูลในฐานอาจเหลือไม่ครบหรือไม่มีแล้ว`,
  },
  restore: {
    title: 'ยืนยันดึงข้อมูลกลับ',
    label: 'ดึงกลับ',
    description: (month) => `ดึงข้อมูลเดือน ${month} จาก archive กลับเข้าฐาน`,
  },
  remove: {
    title: 'ยืนยันลบข้อมูลที่ดึงกลับ',
    label: 'ลบ',
    description: (month) =>
      `ลบข้อมูลเดือน ${month} ที่ดึงกลับไว้ออกจากฐาน ไฟล์ใน archive ยังอยู่`,
  },
}

export function LegacyArchive() {
  const { data, isLoading, isError } = useLegacyArchiveMonths()
  const exportMonth = useExportLegacyMonth()
  const restore = useRestoreLegacyMonth()
  const remove = useRemoveLegacyRestore()
  const writable = legacyWritesEnabled()
  const busy = exportMonth.isPending || restore.isPending || remove.isPending

  const [month, setMonth] = useState('')
  const [target, setTarget] = useState<{ action: Action; month: string }>({
    action: 'export',
    month: '',
  })
  const dialogRef = useRef<ConfirmDialogHandle>(null)

  function ask(action: Action, targetMonth: string) {
    setTarget({ action, month: targetMonth })
    dialogRef.current?.showModal()
  }

  // ยังไม่รู้ว่ามีไฟล์ไหนบ้าง = ห้าม export เพราะอาจเขียนทับ
  const blocker = data ? exportBlocker(month, data) : 'รอรายการ archive'
  const months = [...(data ?? [])].sort((a, b) =>
    b.month.localeCompare(a.month),
  )

  return (
    <Card
      title="Archive ข้อมูลรุ่นเดิม"
      description="ระบบ export เดือนที่แล้วให้อัตโนมัติทุกต้นเดือน"
    >
      {!writable && (
        <div className="alert alert-info">
          <span>{LEGACY_WRITES_DISABLED_MESSAGE} (ดูรายการได้อย่างเดียว)</span>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <label className="form-control">
          <span className="label-text mb-1 block text-xs">
            Export เดือนที่ยังไม่มีไฟล์
          </span>
          <input
            type="month"
            className="input input-sm input-bordered"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={!writable || busy || blocker !== null}
          onClick={() => ask('export', month)}
        >
          Export
        </button>
        {month && blocker && (
          <span className="text-xs text-base-content/60">{blocker}</span>
        )}
      </div>

      {isLoading ? (
        <span className="loading loading-spinner loading-md" />
      ) : isError ? (
        <p className="text-error">ไม่สามารถโหลดรายการ archive ได้</p>
      ) : months.length === 0 ? (
        <p className="text-base-content/60">ยังไม่มีไฟล์ archive</p>
      ) : (
        <div className="scrollbar-slim max-h-[60vh] overflow-auto">
          <table className="table-pin-rows table table-zebra table-sm">
            <thead>
              <tr>
                <th>เดือน</th>
                <th>ขนาด</th>
                <th>สถานะ</th>
                <th className="text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody>
              {months.map((item) => (
                <tr key={item.month}>
                  <td className="tabular-nums">{item.month}</td>
                  <td>{formatBytes(item.sizeBytes)}</td>
                  <td>
                    <Badge tone={item.restored ? 'success' : 'neutral'}>
                      {item.restored ? 'ดึงกลับแล้ว' : 'อยู่ใน archive'}
                    </Badge>
                  </td>
                  <td className="text-right">
                    {item.restored ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-error btn-outline"
                        aria-label={`ลบข้อมูลที่ดึงกลับ ${item.month}`}
                        disabled={!writable || busy}
                        onClick={() => ask('remove', item.month)}
                      >
                        ลบที่ดึงกลับ
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm"
                        aria-label={`ดึงข้อมูลกลับ ${item.month}`}
                        disabled={!writable || busy}
                        onClick={() => ask('restore', item.month)}
                      >
                        ดึงกลับ
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        ref={dialogRef}
        title={CONFIRM[target.action].title}
        description={CONFIRM[target.action].description(target.month)}
        confirmLabel={CONFIRM[target.action].label}
        onConfirm={() => {
          const run = { export: exportMonth, restore, remove }[target.action]
          run.mutate(target.month)
        }}
      />
    </Card>
  )
}
