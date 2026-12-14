'use client'

import { useState } from 'react'

import { Card } from '@/components/ui/Card'
import { useLegacyAlertHistory } from '@/hooks/useLegacyQueries'
import { LEGACY_ALERT_HISTORY_LIMIT } from '@/lib/api/legacy/notifications'

import { LegacyAlertTable } from './LegacyAlertTable'

export function LegacyAlertHistory() {
  const [date, setDate] = useState('')
  const [keyword, setKeyword] = useState('')
  const { data, isLoading, isError } = useLegacyAlertHistory(date)

  const needle = keyword.trim().toLowerCase()
  const alerts = (data ?? []).filter(
    (alert) =>
      !needle ||
      [alert.mcuId, alert.message, alert.device?.name, alert.device?.wardName]
        .concat(alert.device?.hospitalName)
        .some((value) => value?.toLowerCase().includes(needle)),
  )

  return (
    <Card
      title="ประวัติแจ้งเตือนของอุปกรณ์รุ่นเดิม"
      description={date ? undefined : '24 ชั่วโมงล่าสุด'}
    >
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="date"
          className="input input-sm input-bordered"
          aria-label="วันที่"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <input
          type="search"
          className="input input-sm input-bordered w-full sm:max-w-xs"
          aria-label="ค้นหาการแจ้งเตือน"
          placeholder="ค้นหาอุปกรณ์ / ข้อความ"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div>
      {(data?.length ?? 0) >= LEGACY_ALERT_HISTORY_LIMIT && (
        <p className="text-sm text-base-content/60">
          แสดง {LEGACY_ALERT_HISTORY_LIMIT.toLocaleString()} รายการล่าสุด
          การค้นหาจึงครอบคลุมเฉพาะรายการเหล่านี้
        </p>
      )}
      {isLoading ? (
        <span className="loading loading-spinner loading-md" />
      ) : isError ? (
        <p className="text-error">ไม่สามารถโหลดการแจ้งเตือนได้</p>
      ) : (
        <LegacyAlertTable alerts={alerts} showDevice />
      )}
    </Card>
  )
}
