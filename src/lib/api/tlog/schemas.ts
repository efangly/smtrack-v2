import { z } from 'zod'

// `last_status` คือ JSON ดิบของอุปกรณ์ ไม่ normalize — ทุก field ถือว่าอาจไม่มี และ
// ค่าที่ผิดชนิดต้องไม่ทำให้ทั้งรายการพัง
const loose = <T extends z.ZodTypeAny>(schema: T) =>
  schema.optional().catch(undefined)

export const TlogStatusSchema = z
  .object({
    temp: loose(z.object({ ok: z.boolean(), c: z.number().nullable() })),
    trip: loose(
      z.object({
        active: z.boolean(),
        samples: z.number().optional(),
        min: z.number().optional(),
        max: z.number().optional(),
        alarms: z.array(z.string()).optional(),
      }),
    ),
    power: loose(
      z.object({ soc: z.number(), external: z.boolean().optional() }),
    ),
    net: loose(z.object({ rssi: z.number().optional() })),
  })
  .passthrough()
export type TlogStatus = z.infer<typeof TlogStatusSchema>

export const TlogDeviceSchema = z.object({
  sn: z.string(),
  tenant_id: z.string(),
  department_id: z.string(),
  name: z.string(),
  location: z.string(),
  fw_ver: z.string(),
  online: z.boolean(),
  last_online_at: z.string().nullable(),
  last_seen_at: z.string().nullable(),
  last_status: TlogStatusSchema.nullish(),
})
export type TlogDevice = z.infer<typeof TlogDeviceSchema>

export const TlogTripSchema = z.object({
  trip_id: z.string(),
  sn: z.string(),
  trip_date: z.string(),
  trip_number: z.number(),
  complete: z.boolean(),
  acked_upto: z.number(),
  last_seq: z.number(),
  started_at: z.string().nullable(),
  ended_at: z.string().nullable(),
  min_temp: z.number().nullable(),
  max_temp: z.number().nullable(),
  alarms: z.number(),
})
export type TlogTrip = z.infer<typeof TlogTripSchema>

export const TlogRecordSchema = z.object({
  trip_id: z.string(),
  seq: z.number(),
  timestamp: z.string().nullable(),
  event: z.string(),
  temp: z.number().nullable(),
  tempmin: z.number().nullable(),
  tempmax: z.number().nullable(),
  alarm: z.string(),
  // 'fix' | 'last' (ตำแหน่งเก่า) | 'none'
  gnssstate: loose(z.string()),
  latitude: loose(z.number().nullable()),
  longitude: loose(z.number().nullable()),
})
export type TlogRecord = z.infer<typeof TlogRecordSchema>

export const TlogConfigViewSchema = z.object({
  server_rev: z.number(),
  // null จนกว่าอุปกรณ์จะส่ง settings ครั้งแรก
  settings: z
    .object({
      config: z.record(z.string(), z.unknown()),
      editable: z.array(z.string()),
      trip_locked: z.array(z.string()),
      network: z
        .object({
          wifi: z.array(
            z.object({ slot: z.number(), ssid: z.string().nullable() }),
          ),
        })
        .optional()
        .catch(undefined),
    })
    .nullable(),
})
export type TlogConfigView = z.infer<typeof TlogConfigViewSchema>
export type TlogSettings = NonNullable<TlogConfigView['settings']>

export const TlogConfigRevisionSchema = z.object({
  rev: z.number(),
  state: z.string(),
  config: z.record(z.string(), z.unknown()).nullish(),
  wifi: z
    .object({
      add: z.array(z.object({ ssid: z.string() })).optional(),
      del: z.array(z.union([z.string(), z.number()])).optional(),
    })
    .nullish(),
  errors: z.record(z.string(), z.string()).nullish(),
  created_at: z.string(),
  applied_at: z.string().nullable(),
})
export type TlogConfigRevision = z.infer<typeof TlogConfigRevisionSchema>

export const TlogFirmwareSchema = z.object({
  id: z.number(),
  filename: z.string(),
  version: z.string(),
  sha256: z.string(),
  uploaded_at: z.string(),
  // มีเฉพาะ hotfix
  sn: z.string().optional(),
  retired: z.boolean().optional(),
  url: z.string().optional(),
})
export type TlogFirmware = z.infer<typeof TlogFirmwareSchema>

export const TlogOtaJobSchema = z.object({
  version: z.string(),
  filename: z.string(),
  state: z.string(),
  pct: z.number(),
  reason: z.string().optional(),
  updated_at: z.string(),
})
export type TlogOtaJob = z.infer<typeof TlogOtaJobSchema>
