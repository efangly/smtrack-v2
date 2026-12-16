export interface SseFrame {
  event: string
  data: string
}

/**
 * parser ของ SSE สำหรับอ่านจาก fetch stream (ต้องตั้ง `Authorization` เอง จึงใช้
 * `EventSource` ไม่ได้) รับข้อความเป็นท่อน ๆ ที่อาจตัดกลางบรรทัด
 */
export function createSseParser(onFrame: (frame: SseFrame) => void) {
  let buffer = ''
  let event = ''
  let data: string[] = []

  return (chunk: string) => {
    buffer += chunk
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (line === '') {
        if (event && data.length) onFrame({ event, data: data.join('\n') })
        event = ''
        data = []
      } else if (line.startsWith('event:')) {
        event = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        data.push(line.slice(5).replace(/^ /, ''))
      }
      // บรรทัดที่ขึ้นต้นด้วย ':' คือ comment (ping) — ข้าม
    }
  }
}
