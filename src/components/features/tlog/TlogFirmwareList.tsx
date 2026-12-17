'use client'

import { useRef, useState } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { useCanPublishTlogFirmware } from '@/hooks/useCanManageTlog'
import {
  useDeleteTlogFirmware,
  useTlogFirmwares,
  useUploadTlogFirmware,
} from '@/hooks/useTlogManage'
import { versionFromFilename } from '@/lib/api/tlog/firmware'
import type { TlogFirmware } from '@/lib/api/tlog/schemas'
import { formatDateTime } from '@/lib/utils'

export function TlogFirmwareList() {
  const { data, isLoading } = useTlogFirmwares()
  const canPublish = useCanPublishTlogFirmware()
  const remove = useDeleteTlogFirmware()
  const [target, setTarget] = useState<TlogFirmware | null>(null)
  const confirmRef = useRef<ConfirmDialogHandle>(null)

  return (
    <Card
      title="เฟิร์มแวร์ tlog"
      description="รายการนี้ใช้ร่วมกันทุกองค์กร รุ่นทั่วไปที่อัปโหลดล่าสุดคือรุ่นที่กล่องทุกตัวจะได้รับ (ยกเว้นกล่องที่มี hotfix)"
    >
      {canPublish && <UploadForm />}

      {isLoading ? (
        <span className="loading loading-spinner loading-md" />
      ) : !data ? (
        <p className="text-error">ไม่สามารถโหลดรายการเฟิร์มแวร์ได้</p>
      ) : data.length === 0 ? (
        <p className="text-base-content/60">ยังไม่มีเฟิร์มแวร์</p>
      ) : (
        <div className="scrollbar-slim overflow-x-auto">
          <table className="table table-zebra table-sm">
            <thead>
              <tr>
                <th>เวอร์ชัน</th>
                <th>ไฟล์</th>
                <th>SHA-256</th>
                <th>เพิ่มเมื่อ</th>
                {canPublish && <th aria-label="จัดการ" />}
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">
                    <div className="flex flex-wrap items-center gap-1">
                      {item.version}
                      {item.sn && <Badge tone="info">hotfix {item.sn}</Badge>}
                      {item.retired && <Badge tone="neutral">ยกเลิกแล้ว</Badge>}
                    </div>
                  </td>
                  <td className="font-mono">
                    {item.url ? (
                      <a className="link" href={item.url} download>
                        {item.filename}
                      </a>
                    ) : (
                      item.filename
                    )}
                  </td>
                  <td
                    className="max-w-48 truncate font-mono text-xs"
                    title={item.sha256}
                  >
                    {item.sha256 || '—'}
                  </td>
                  <td className="whitespace-nowrap">
                    {formatDateTime(item.uploaded_at)}
                  </td>
                  {canPublish && (
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs text-error"
                        aria-label={`ลบ ${item.filename}`}
                        disabled={remove.isPending}
                        onClick={() => {
                          setTarget(item)
                          confirmRef.current?.showModal()
                        }}
                      >
                        ลบ
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันลบเฟิร์มแวร์"
        description={`ลบ ${target?.filename ?? ''} ทั้งรายการและไฟล์ กู้คืนไม่ได้ กล่องที่เคยได้รุ่นนี้เป็นรุ่นล่าสุดจะได้รุ่นก่อนหน้าแทน`}
        confirmLabel="ลบ"
        onConfirm={() => {
          if (target) remove.mutate(target.id)
        }}
      />
    </Card>
  )
}

function UploadForm() {
  const upload = useUploadTlogFirmware()
  const [file, setFile] = useState<File | null>(null)
  const [version, setVersion] = useState('')
  const [sn, setSn] = useState('')
  // เปลี่ยน key เพื่อล้างช่องเลือกไฟล์ (ตั้ง value ของ input file ตรง ๆ ไม่ได้)
  const [round, setRound] = useState(0)
  const confirmRef = useRef<ConfirmDialogHandle>(null)

  return (
    <form
      className="grid items-end gap-3 sm:grid-cols-4"
      onSubmit={(event) => {
        event.preventDefault()
        confirmRef.current?.showModal()
      }}
    >
      <label className="form-control">
        <span className="label-text mb-1 block text-xs">ไฟล์ .bin *</span>
        <input
          key={round}
          type="file"
          accept=".bin"
          className="file-input file-input-sm file-input-bordered w-full"
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null
            setFile(next)
            setVersion(next ? versionFromFilename(next.name) : '')
          }}
        />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 block text-xs">เวอร์ชัน *</span>
        <input
          className="input input-sm input-bordered w-full font-mono"
          value={version}
          onChange={(event) => setVersion(event.target.value.trim())}
        />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 block text-xs">SN (เฉพาะ hotfix)</span>
        <input
          className="input input-sm input-bordered w-full font-mono"
          placeholder="เว้นว่าง = ทุกกล่อง"
          value={sn}
          onChange={(event) => setSn(event.target.value.trim())}
        />
      </label>
      <button
        type="submit"
        className="btn btn-sm btn-primary justify-self-start"
        disabled={upload.isPending || !file || !version}
      >
        {upload.isPending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : (
          'อัปโหลด'
        )}
      </button>
      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันอัปโหลดเฟิร์มแวร์"
        description={`${file?.name ?? ''} เวอร์ชัน ${version} จะมีผลทันที: ${
          sn ? `กล่อง ${sn}` : 'กล่องทุกตัวของทุกองค์กร'
        } จะเห็นเป็นรุ่นล่าสุด`}
        confirmLabel="อัปโหลด"
        onConfirm={() => {
          if (!file) return
          upload.mutate(
            { file, version, sn: sn || undefined },
            {
              onSuccess: () => {
                setFile(null)
                setVersion('')
                setSn('')
                setRound((n) => n + 1)
              },
            },
          )
        }}
      />
    </form>
  )
}
