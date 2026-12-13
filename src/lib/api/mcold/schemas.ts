import { z } from 'zod'

// `last_status` คือ JSON ดิบของอุปกรณ์ ไม่ normalize — ทุก field ถือว่าอาจไม่มี และ
// ค่าที่ผิดชนิดต้องไม่ทำให้ทั้งรายการพัง
const loose = <T extends z.ZodTypeAny>(schema: T) =>
  schema.optional().catch(undefined)

export const McoldStatusSchema = z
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
export type McoldStatus = z.infer<typeof McoldStatusSchema>

export const McoldDeviceSchema = z.object({
  sn: z.string(),
  tenant_id: z.string(),
  department_id: z.string(),
  name: z.string(),
  location: z.string(),
  fw_ver: z.string(),
  online: z.boolean(),
  last_online_at: z.string().nullable(),
  last_seen_at: z.string().nullable(),
  last_status: McoldStatusSchema.nullish(),
})
export type McoldDevice = z.infer<typeof McoldDeviceSchema>

export const McoldTripSchema = z.object({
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
export type McoldTrip = z.infer<typeof McoldTripSchema>

export const McoldRecordSchema = z.object({
  trip_id: z.string(),
  seq: z.number(),
  timestamp: z.string().nullable(),
  event: z.string(),
  temp: z.number().nullable(),
  tempmin: z.number().nullable(),
  tempmax: z.number().nullable(),
  alarm: z.string(),
})
export type McoldRecord = z.infer<typeof McoldRecordSchema>

export const McoldConfigViewSchema = z.object({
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
export type McoldConfigView = z.infer<typeof McoldConfigViewSchema>
export type McoldSettings = NonNullable<McoldConfigView['settings']>

export const McoldConfigRevisionSchema = z.object({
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
export type McoldConfigRevision = z.infer<typeof McoldConfigRevisionSchema>

export const McoldFirmwareSchema = z.object({
  id: z.number(),
  filename: z.string(),
  version: z.string(),
  sha256: z.string(),
  uploaded_at: z.string(),
})
export type McoldFirmware = z.infer<typeof McoldFirmwareSchema>

export const McoldOtaJobSchema = z.object({
  version: z.string(),
  filename: z.string(),
  state: z.string(),
  pct: z.number(),
  reason: z.string().optional(),
  updated_at: z.string(),
})
export type McoldOtaJob = z.infer<typeof McoldOtaJobSchema>
