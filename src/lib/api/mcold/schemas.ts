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
