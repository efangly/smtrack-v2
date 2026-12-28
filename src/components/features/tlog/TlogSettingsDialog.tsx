'use client'

import { Settings } from 'lucide-react'
import { useRef, useState } from 'react'
import toast from 'react-hot-toast'

import { Badge } from '@/components/ui/Badge'
import {
  ConfirmDialog,
  type ConfirmDialogHandle,
} from '@/components/ui/ConfirmDialog'
import { useCanManageTlog } from '@/hooks/useCanManageTlog'
import { useTlogConfig, useTlogConfigHistory } from '@/hooks/useTlogManage'
import {
  CONFIG_LABELS,
  configChanges,
  isTripLocked,
} from '@/lib/api/tlog/config'
import { pushTlogConfig } from '@/lib/api/tlog/manage'
import type { TlogConfigRevision, TlogSettings } from '@/lib/api/tlog/schemas'
import { formatDateTime } from '@/lib/utils'

import { TlogOtaSection } from './TlogOtaSection'
import { TlogWifiSection } from './TlogWifiSection'

const STATE_BADGE: Record<
  string,
  { tone: 'success' | 'warning' | 'error' | 'neutral'; label: string }
> = {
  pending: { tone: 'neutral', label: 'รออุปกรณ์' },
  ok: { tone: 'success', label: 'ใช้แล้ว' },
  partial: { tone: 'warning', label: 'ใช้บางส่วน' },
  refused: { tone: 'error', label: 'อุปกรณ์ปฏิเสธ' },
  superseded: { tone: 'neutral', label: 'รวมกับคำสั่งใหม่' },
}

function describe(revision: TlogConfigRevision): string {
  const parts = Object.entries(revision.config ?? {}).map(
    ([key, value]) => `${CONFIG_LABELS[key] ?? key}: ${String(value)}`,
  )
  parts.push(
    ...(revision.wifi?.add ?? []).map((wifi) => `เพิ่ม Wi-Fi ${wifi.ssid}`),
    ...(revision.wifi?.del ?? []).map((slot) => `ลบ Wi-Fi ${slot}`),
  )
  return parts.join(' · ') || '—'
}

function ConfigForm({
  sn,
  settings,
  tripActive,
  onSent,
}: {
  sn: string
  settings: TlogSettings
  tripActive: boolean
  onSent: () => void
}) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const confirmRef = useRef<ConfirmDialogHandle>(null)
  const { changes, invalid } = configChanges(values, settings, tripActive)
  const count = Object.keys(changes).length

  async function send() {
    setSending(true)
    try {
      await pushTlogConfig(sn, { config: changes })
      toast.success('ส่งค่าตั้งแล้ว รออุปกรณ์ตอบรับ')
      setValues({})
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ส่งไม่สำเร็จ')
    } finally {
      setSending(false)
      onSent()
    }
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {settings.editable.map((key) => {
          const locked = isTripLocked(key, settings, tripActive)
          const current = settings.config[key]
          const value = values[key] ?? String(current ?? '')
          const change = (next: string) =>
            setValues((all) => ({ ...all, [key]: next }))
          return (
            <label key={key} className="form-control">
              <span className="label-text mb-1 block text-sm">
                {CONFIG_LABELS[key] ?? key}
              </span>
              {typeof current === 'boolean' ? (
                <select
                  className="select select-bordered w-full"
                  value={value}
                  disabled={locked}
                  onChange={(event) => change(event.target.value)}
                >
                  <option value="true">เปิด</option>
                  <option value="false">ปิด</option>
                </select>
              ) : (
                <input
                  className="input input-bordered w-full"
                  inputMode={typeof current === 'string' ? 'text' : 'decimal'}
                  value={value}
                  disabled={locked}
                  onChange={(event) => change(event.target.value)}
                />
              )}
              {locked && (
                <span className="mt-1 text-sm text-warning">
                  แก้ไม่ได้ระหว่าง trip
                </span>
              )}
              {invalid.includes(key) && (
                <span className="mt-1 text-sm text-error">ต้องเป็นตัวเลข</span>
              )}
            </label>
          )
        })}
      </div>
      <button
        type="button"
        className="btn btn-sm btn-primary self-start"
        disabled={sending || count === 0 || invalid.length > 0}
        onClick={() => confirmRef.current?.showModal()}
      >
        ส่งค่าตั้ง
      </button>
      <ConfirmDialog
        ref={confirmRef}
        title="ยืนยันส่งค่าตั้งไปยังอุปกรณ์"
        description={`ส่ง ${count} ค่าไปยัง ${sn} อุปกรณ์จะใช้เมื่อเชื่อมต่อครั้งถัดไป`}
        confirmLabel="ส่ง"
        onConfirm={send}
      />
    </>
  )
}

export function TlogSettingsDialog({
  sn,
  currentVersion,
  tripActive,
}: {
  sn: string
  currentVersion: string
  tripActive: boolean
}) {
  const [open, setOpen] = useState(false)
  const canManage = useCanManageTlog()
  const history = useTlogConfigHistory(sn)
  // ประวัติเรียง rev ใหม่ก่อน; `foam` รวมคำสั่งที่ค้างเข้า rev ถัดไป
  const waiting = history.data?.[0]?.state === 'pending'

  return (
    <>
      {waiting && <Badge tone="neutral">{STATE_BADGE.pending.label}</Badge>}
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => setOpen(true)}
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
        ตั้งค่าอุปกรณ์
      </button>

      {/* mount เมื่อเปิดเท่านั้น ปิดแล้วรหัส Wi-Fi ที่พิมพ์ค้างไว้ต้องหายไป */}
      {open && (
        <dialog
          ref={(dialog) => {
            if (dialog && !dialog.open) dialog.showModal()
          }}
          className="modal"
          aria-label="ตั้งค่าอุปกรณ์"
          // React ส่ง `close` ของกล่องยืนยันที่ซ้อนอยู่ขึ้นมาด้วย
          onClose={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          <div className="modal-box flex max-w-4xl flex-col gap-4">
            {/* ส่วนบนยังโหลดอยู่ตอนเปิด ไม่งั้นโฟกัสไปตกที่ช่องด้านล่างและจอเลื่อนตาม */}
            <h3 tabIndex={-1} className="text-lg font-bold outline-none">
              ตั้งค่าอุปกรณ์
            </h3>
            <SettingsBody sn={sn} tripActive={tripActive} />
            {canManage && (
              <TlogOtaSection sn={sn} currentVersion={currentVersion} />
            )}
            <div className="modal-action">
              <form method="dialog">
                <button className="btn">ปิด</button>
              </form>
            </div>
          </div>
        </dialog>
      )}
    </>
  )
}

function SettingsBody({ sn, tripActive }: { sn: string; tripActive: boolean }) {
  const config = useTlogConfig(sn)
  const history = useTlogConfigHistory(sn)
  const canManage = useCanManageTlog()
  const settings = config.data?.settings
  // ประวัติเรียง rev ใหม่ก่อน; `foam` รวมคำสั่งที่ค้างเข้า rev ถัดไป
  const waiting = history.data?.[0]?.state === 'pending'

  const refresh = () => {
    config.refetch()
    history.refetch()
  }

  return (
    <>
      {config.data && (
        <p className="text-sm text-base-content/60">
          rev ที่อุปกรณ์ใช้อยู่: {config.data.server_rev}
        </p>
      )}
      {config.isLoading ? (
        <span className="loading loading-spinner loading-md" />
      ) : !config.data ? (
        <p className="text-error">ไม่สามารถโหลดค่าตั้งได้</p>
      ) : !settings ? (
        <p className="text-base-content/60">
          อุปกรณ์ยังไม่เคยส่งค่าตั้ง จึงยังแก้ไม่ได้
        </p>
      ) : canManage ? (
        <>
          {waiting && (
            <p role="alert" className="alert alert-warning text-sm">
              อุปกรณ์ยังไม่ได้รับคำสั่งล่าสุด (rev {history.data?.[0]?.rev})
              ถ้าส่งคำสั่งใหม่ตอนนี้ คำสั่งเดิมจะถูกรวมไปด้วย
            </p>
          )}
          <ConfigForm
            sn={sn}
            settings={settings}
            tripActive={tripActive}
            onSent={refresh}
          />
          <TlogWifiSection
            sn={sn}
            slots={settings.network?.wifi ?? []}
            onSent={refresh}
          />
        </>
      ) : (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          {Object.entries(settings.config).map(([key, value]) => (
            <div key={key}>
              <dt className="text-sm text-base-content/60">
                {CONFIG_LABELS[key] ?? key}
              </dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      {history.data && history.data.length > 0 && (
        <div className="scrollbar-slim overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>rev</th>
                <th>การเปลี่ยนแปลง</th>
                <th>สั่งเมื่อ</th>
                <th>ผล</th>
              </tr>
            </thead>
            <tbody>
              {history.data.map((revision) => {
                const badge = STATE_BADGE[revision.state] ?? {
                  tone: 'neutral' as const,
                  label: revision.state,
                }
                return (
                  <tr key={revision.rev}>
                    <td className="tabular-nums">{revision.rev}</td>
                    <td className="break-words">
                      {describe(revision)}
                      {Object.entries(revision.errors ?? {}).map(
                        ([key, message]) => (
                          <span key={key} className="block text-sm text-error">
                            {key}: {message}
                          </span>
                        ),
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {formatDateTime(revision.created_at)}
                    </td>
                    <td>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
