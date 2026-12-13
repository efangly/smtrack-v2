'use client'

import { useState } from 'react'

import { Card } from '@/components/ui/Card'
import {
  useCreateMcoldFirmware,
  useMcoldFirmwares,
} from '@/hooks/useMcoldManage'
import { formatDateTime } from '@/lib/utils'

const EMPTY = { filename: '', version: '', sha256: '' }

export function McoldFirmwareList() {
  const { data, isLoading } = useMcoldFirmwares()
  const create = useCreateMcoldFirmware()
  const [form, setForm] = useState(EMPTY)
  const filenameError =
    form.filename && /[\s/\\]/.test(form.filename)
      ? 'ชื่อไฟล์ห้ามมีช่องว่างหรือ path'
      : ''

  return (
    <Card
      title="เฟิร์มแวร์ mCOLD"
      description="บันทึกเฉพาะข้อมูลของไฟล์ ต้องวางไฟล์ .bin ที่ลงนามแล้วบน file host ก่อน ไม่งั้นอุปกรณ์จะรายงานว่าไม่มีไฟล์ · รายการนี้ใช้ร่วมกันทุกองค์กร"
    >
      <form
        className="grid items-end gap-3 sm:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault()
          create.mutate(form, { onSuccess: () => setForm(EMPTY) })
        }}
      >
        {(
          [
            ['filename', 'ชื่อไฟล์ *'],
            ['version', 'เวอร์ชัน *'],
            ['sha256', 'SHA-256'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="form-control">
            <span className="label-text mb-1 block text-xs">{label}</span>
            <input
              className="input input-sm input-bordered w-full font-mono"
              value={form[key]}
              onChange={(event) =>
                setForm({ ...form, [key]: event.target.value.trim() })
              }
            />
          </label>
        ))}
        <button
          type="submit"
          className="btn btn-sm btn-primary justify-self-start"
          disabled={
            create.isPending ||
            !form.filename ||
            !form.version ||
            !!filenameError
          }
        >
          เพิ่ม
        </button>
      </form>
      {filenameError && <p className="text-xs text-error">{filenameError}</p>}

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
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium">{item.version}</td>
                  <td className="font-mono">{item.filename}</td>
                  <td className="max-w-48 truncate font-mono text-xs">
                    {item.sha256 || '—'}
                  </td>
                  <td className="whitespace-nowrap">
                    {formatDateTime(item.uploaded_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
