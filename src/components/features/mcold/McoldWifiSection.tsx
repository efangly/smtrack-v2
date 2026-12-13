'use client'

import { useRef, useState } from 'react'
import toast from 'react-hot-toast'

import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { EMPTY_WIFI, toWifiInput, type WifiForm } from '@/lib/api/mcold/config'
import { pushMcoldConfig, type McoldConfigPush } from '@/lib/api/mcold/manage'

const STATIC_LABELS = {
  ip: 'IP',
  gateway: 'Gateway',
  subnet: 'Subnet',
  dns: 'DNS',
} as const

/**
 * รหัส Wi-Fi ต้องไม่ค้างในแอป: เก็บใน state ของฟอร์มเท่านั้น ล้างทันทีหลังส่ง และ
 * **ไม่ใช้ `useMutation`** เพราะ mutation cache จะเก็บ variables (และ error ที่แนบ
 * request body) ไว้ต่อ
 */
export function McoldWifiSection({
  sn,
  slots,
  onSent,
}: {
  sn: string
  slots: { slot: number; ssid: string | null }[]
  onSent: () => void
}) {
  const [form, setForm] = useState<WifiForm>(EMPTY_WIFI)
  const [sending, setSending] = useState(false)
  const [removing, setRemoving] = useState<number>(0)
  const confirmRef = useRef<ConfirmDialogHandle>(null)
  const set = (patch: Partial<WifiForm>) =>
    setForm((current) => ({ ...current, ...patch }))

  async function send(wifi: NonNullable<McoldConfigPush['wifi']>) {
    setSending(true)
    try {
      await pushMcoldConfig(sn, { wifi })
      toast.success('ส่งการตั้งค่า Wi-Fi แล้ว')
      setForm(EMPTY_WIFI)
    } catch (error) {
      set({ pass: '' })
      toast.error(error instanceof Error ? error.message : 'ส่งไม่สำเร็จ')
    } finally {
      setSending(false)
      onSent()
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-base-300 pt-4">
      <h3 className="text-sm font-semibold">Wi-Fi</h3>
      <ul className="flex flex-col gap-1 text-sm">
        {slots
          .filter((item) => item.ssid)
          .map((item) => (
            <li key={item.slot} className="flex items-center gap-3">
              <span>
                {item.slot}. {item.ssid}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-xs text-error"
                aria-label={`ลบ Wi-Fi ${item.ssid}`}
                disabled={sending}
                onClick={() => {
                  setRemoving(item.slot)
                  confirmRef.current?.showModal()
                }}
              >
                ลบ
              </button>
            </li>
          ))}
      </ul>

      <form
        className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault()
          const result = toWifiInput(form)
          if ('error' in result) toast.error(result.error)
          else send({ add: [result.input] })
        }}
      >
        <label className="form-control">
          <span className="label-text mb-1 block text-xs">SSID</span>
          <input
            className="input input-sm input-bordered w-full"
            value={form.ssid}
            onChange={(event) => set({ ssid: event.target.value })}
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 block text-xs">รหัสผ่าน Wi-Fi</span>
          <input
            type="password"
            autoComplete="new-password"
            className="input input-sm input-bordered w-full"
            value={form.pass}
            onChange={(event) => set({ pass: event.target.value })}
          />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 block text-xs">ช่อง</span>
          <select
            className="select select-sm select-bordered w-full"
            value={form.slot}
            onChange={(event) => set({ slot: event.target.value })}
          >
            <option value="">อัตโนมัติ</option>
            {[1, 2, 3, 4, 5].map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={form.dhcp}
            onChange={(event) => set({ dhcp: event.target.checked })}
          />
          รับ IP อัตโนมัติ (DHCP)
        </label>
        {!form.dhcp &&
          Object.entries(STATIC_LABELS).map(([key, label]) => (
            <label key={key} className="form-control">
              <span className="label-text mb-1 block text-xs">{label}</span>
              <input
                className="input input-sm input-bordered w-full"
                value={form[key as keyof typeof STATIC_LABELS]}
                onChange={(event) => set({ [key]: event.target.value })}
              />
            </label>
          ))}
        <button
          type="submit"
          className="btn btn-sm justify-self-start"
          disabled={sending || !form.ssid.trim()}
        >
          เพิ่ม Wi-Fi
        </button>
      </form>

      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันลบ Wi-Fi"
        description={`ลบ Wi-Fi ช่อง ${removing} ออกจาก ${sn} ถ้าเป็นเครือข่ายเดียวที่ใช้อยู่ อุปกรณ์จะออนไลน์ไม่ได้`}
        confirmLabel="ลบ"
        onConfirm={() => send({ del: [removing] })}
      />
    </div>
  )
}
