'use client'

import { useState } from 'react'

import { useTenants, useTenantWords } from '@/hooks/useTenants'
import { Badge } from '@/components/ui/Badge'
import { ImageUploadField } from '@/components/ui/ImageUploadField'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useUpdateMyPicture } from '@/hooks/useUpdateMyPicture'
import { resolveApiImageUrl } from '@/lib/imageUrl'
import { roleLabel } from '@/types/auth'

export function AccountCard() {
  const { data: user, payload, hydrated } = useCurrentUser()
  const updatePicture = useUpdateMyPicture()
  const [pic, setPic] = useState<File | null>(null)
  const { tenantById } = useTenants(hydrated)
  const { tenantWord, departmentWord } = useTenantWords(
    tenantById.get(payload?.tenantId ?? '') ?? user?.tenant,
    hydrated,
  )

  if (!hydrated || !payload) {
    return (
      <span className="text-sm text-base-content/60">ไม่พบข้อมูลผู้ใช้</span>
    )
  }

  const displayName = user?.display ?? payload.name

  const rows: { label: string; value: string }[] = [
    { label: 'ชื่อผู้ใช้', value: user?.username ?? '-' },
    { label: 'ชื่อที่แสดง', value: displayName },
    {
      label: departmentWord,
      value: user?.departments?.map((d) => d.name).join(', ') || '-',
    },
    {
      label: tenantWord,
      value: user?.tenant?.name ?? '-',
    },
  ]

  // บันทึกเฉพาะรูป — useUpdateMyPicture invalidate ['me', id] ซึ่งเป็น query เดียวกับที่
  // useCurrentUser ใช้ รูปใหม่จึงขึ้นเองทั้งการ์ดนี้และ sidebar โดยไม่ต้อง refresh
  const savePic = () => {
    if (!pic) return
    updatePicture.mutate(
      { id: payload.id, image: pic },
      { onSuccess: () => setPic(null) },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <ImageUploadField
          label="รูปโปรไฟล์"
          currentUrl={resolveApiImageUrl(user?.pic)}
          value={pic}
          onChange={setPic}
          shape="circle"
          size={96}
          fallback={
            <span className="text-2xl font-semibold uppercase">
              {displayName.trim().charAt(0) || '?'}
            </span>
          }
          disabled={updatePicture.isPending}
        />

        {pic && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={savePic}
            disabled={updatePicture.isPending}
          >
            {updatePicture.isPending && (
              <span className="loading loading-spinner loading-xs" />
            )}
            บันทึกรูป
          </button>
        )}
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-xs text-base-content/60">{row.label}</dt>
            <dd className="font-medium break-words">{row.value}</dd>
          </div>
        ))}
        <div>
          <dt className="text-xs text-base-content/60">สิทธิ์</dt>
          <dd className="mt-0.5">
            <Badge tone="info">{roleLabel(payload.role)}</Badge>
          </dd>
        </div>
      </dl>
    </div>
  )
}
