import { NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import type { NextRequest } from 'next/server'

// Products management is ADMIN-only; everything else under /admin (dashboard, orders)
// is open to ADMIN and STAFF.
const ADMIN_ONLY_PREFIXES = ['/admin/products', '/api/admin/products', '/api/admin/upload']

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  const { pathname } = req.nextUrl
  const isAdminApi = pathname.startsWith('/api/admin')
  const requiresAdminOnly = ADMIN_ONLY_PREFIXES.some((p) => pathname.startsWith(p))

  if (!token) {
    if (isAdminApi) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const url = req.nextUrl.clone()
    url.pathname = '/'
    url.searchParams.set('signin', '1')
    return NextResponse.redirect(url)
  }

  const allowed = requiresAdminOnly
    ? token.role === 'ADMIN'
    : token.role === 'ADMIN' || token.role === 'STAFF'

  if (!allowed) {
    if (isAdminApi) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const url = req.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
