'use client'

import { useState, type KeyboardEvent } from 'react'

import { useSaveTenantLabels } from '@/hooks/useTenantMutations'
import { useTenants } from '@/hooks/useTenants'
import {
  DEFAULT_LABELS_BY_KIND,
  toLabelDraft,
  toLabelsPayload,
  type LabelDraft,
  type LabelKey,
  type TenantKind,
} from '@/lib/api/tenants'

const FIELDS: { key: LabelKey; title: string }[] = [
  { key: 'tenant', title: 'คำเรียกองค์กร' },
  { key: 'department', title: 'คำเรียกหน่วยงานย่อย' },
]

const LANGS = [
  { lang: 'th', title: 'ไทย' },
  { lang: 'en', title: 'อังกฤษ' },
] as const

/**
 * อยู่ในฟอร์มแก้ไของค์กร จึงไม่มี <form> ของตัวเอง — มีปุ่มบันทึกแยก เพราะเป็น
 * คนละ endpoint
 */
export function TenantLabelsSection({ tenantId }: { tenantId: string }) {
  const { tenantById } = useTenants()
  const tenant = tenantById.get(tenantId)
  const save = useSaveTenantLabels(tenantId)
  // null = ยังไม่แก้ แสดงค่าจาก server
  const [edited, setEdited] = useState<LabelDraft | null>(null)

  if (!tenant) return null

  const draft = edited ?? toLabelDraft(tenant)
  const defaults =
    DEFAULT_LABELS_BY_KIND[tenant.kind as TenantKind] ??
    DEFAULT_LABELS_BY_KIND.OTHER

  const submit = () => {
    if (!edited || save.isPending) return
    save.mutate(toLabelsPayload(tenant.kind, edited), {
      onSuccess: () => setEdited(null),
    })
  }

  // Enter ในช่องนี้ต้องไม่ submit ฟอร์มองค์กรที่ครอบอยู่
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    submit()
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="divider my-0">คำเรียกที่แสดงในระบบ</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, title }) =>
          LANGS.map(({ lang, title: langTitle }) => (
            <label key={`${key}-${lang}`} className="form-control">
              <span className="label-text mb-1 block text-xs">
                {title} ({langTitle})
              </span>
              <input
                className="input input-sm input-bordered w-full"
                maxLength={100}
                placeholder={defaults[key][lang]}
                value={draft[key][lang]}
                onKeyDown={onKeyDown}
                onChange={(event) =>
                  setEdited({
                    ...draft,
                    [key]: { ...draft[key], [lang]: event.target.value },
                  })
                }
              />
            </label>
          )),
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-base-content/60">
          เว้นว่าง = ใช้ค่าเริ่มต้นตามประเภท
        </p>
        <button
          type="button"
          className="btn btn-sm btn-outline btn-primary"
          disabled={!edited || save.isPending}
          onClick={submit}
        >
          {save.isPending && (
            <span className="loading loading-spinner loading-xs" />
          )}
          บันทึกคำเรียก
        </button>
      </div>
    </div>
  )
}
