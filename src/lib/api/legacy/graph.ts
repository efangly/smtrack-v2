import { z } from 'zod'

import { legacyApiClient } from './client'

const LegacyGraphSchema = z.array(
  z.object({ time: z.string(), temp: z.number().nullable() }),
)
export type LegacyGraphPoint = z.infer<typeof LegacyGraphSchema>[number]

/** `filter` = `day` | `week` | `month` หรือ `YYYY-MM-DD,YYYY-MM-DD` */
export async function getLegacyGraph(
  sn: string,
  filter: string,
): Promise<LegacyGraphPoint[]> {
  const { data } = await legacyApiClient.get('/graph', {
    params: { sn, filter },
  })
  return LegacyGraphSchema.parse(data)
}
