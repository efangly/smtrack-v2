import { NextResponse, type NextRequest } from 'next/server'

const TOKEN_COOKIE_NAME = 'smtrack.authToken'
const LOGIN_PATH = '/login'

// หน้า public ที่ mobile app ลิงก์มา — เปิดได้ทั้งมีและไม่มี token ห้ามเปลี่ยน path
const PUBLIC_PATHS = ['/privacy-policy', '/terms-conditions']

export function proxy(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE_NAME)?.value
  const isLoginPath = request.nextUrl.pathname === LOGIN_PATH

  if (PUBLIC_PATHS.includes(request.nextUrl.pathname)) {
    return NextResponse.next()
  }

  if (!token && !isLoginPath) {
    const url = request.nextUrl.clone()
    url.pathname = LOGIN_PATH
    return NextResponse.redirect(url)
  }

  if (token && isLoginPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  // `/api/*` เป็น proxy ที่ตรวจ Authorization เอง ห้าม redirect ไปหน้า login
  // `images/` คือโลโก้/แบนเนอร์ที่หน้า login ต้องใช้ก่อนมี token
  matcher: ['/((?!api/|images/|_next/static|_next/image|favicon.ico).*)'],
}
