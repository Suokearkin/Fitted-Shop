import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'

const BACKOFFICE_ROLES = ['ADMIN', 'STAFF']

/** ADMIN or STAFF — access to the admin shell and order management. */
export async function getBackofficeSession() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !BACKOFFICE_ROLES.includes(session.user.role)) return null
  return session
}

/** ADMIN only — product management and other sensitive actions. */
export async function getAdminSession() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || session.user.role !== 'ADMIN') return null
  return session
}

/** For use in server components/layouts — redirects users without backoffice access. */
export async function requireBackofficePage() {
  const session = await getBackofficeSession()
  if (!session) redirect('/')
  return session
}

/** For use in server components/layouts — redirects non-admins. */
export async function requireAdminPage() {
  const session = await getAdminSession()
  if (!session) redirect('/')
  return session
}

/** For use in route handlers — returns null; caller responds with 403 JSON. */
export async function requireBackofficeApi() {
  return getBackofficeSession()
}

/** For use in route handlers — returns null; caller responds with 403 JSON. */
export async function requireAdminApi() {
  return getAdminSession()
}
