import type { NextRequest } from 'next/server'

// foam ไม่มี CORS จึงส่งต่อผ่าน origin เดียวกับหน้าเว็บ ส่งเฉพาะสิ่งที่ foam ต้องใช้
// (cookie ของเว็บไม่ถูกส่งออกไป) สิทธิ์เขียนตรวจที่ foam จาก token เดียวกัน
const PREFIX = '/api/mcold/'

async function forward(request: NextRequest) {
  const base = process.env.MCOLD_API_BASE_URL?.replace(/\/+$/, '')
  if (!base) {
    return Response.json(
      { error: 'ยังไม่ได้ตั้งค่า mCOLD API' },
      { status: 503 },
    )
  }
  const authorization = request.headers.get('authorization')
  if (!authorization) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const root = new URL(`${base}/api/v1/`)
  const target = new URL(request.nextUrl.pathname.slice(PREFIX.length), root)
  target.search = request.nextUrl.search
  // `..` (รวมแบบ encode) ต้องพาออกนอก /api/v1 ของ service ไม่ได้
  if (!target.href.startsWith(root.href)) {
    return Response.json({ error: 'not found' }, { status: 404 })
  }

  const headers: Record<string, string> = {
    authorization,
    accept: request.headers.get('accept') ?? '*/*',
  }
  const contentType = request.headers.get('content-type')
  if (contentType) headers['content-type'] = contentType

  let upstream: Response
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual',
      // ปิดแท็บ/เปลี่ยนหน้า = ปิด stream ฝั่ง foam ด้วย
      signal: request.signal,
    })
  } catch {
    return Response.json({ error: 'ติดต่อ mCOLD ไม่ได้' }, { status: 502 })
  }

  // 204 ห้ามมี body
  return new Response(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: {
      'content-type':
        upstream.headers.get('content-type') ?? 'application/json',
      'cache-control': 'no-cache, no-transform',
      // กัน reverse proxy buffer SSE
      'x-accel-buffering': 'no',
    },
  })
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST }
