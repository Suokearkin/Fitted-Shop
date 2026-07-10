import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { CART_COOKIE } from '@/lib/cart-session'

function scope(req: NextRequest, userId: string | null) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  return userId ? { userId } : { sessionId: sid, userId: null }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const items = await db.notification.findMany({
    where: scope(req, userId),
    orderBy: { createdAt: 'desc' },
    take: 20,
  })
  const unread = await db.notification.count({ where: { ...scope(req, userId), read: false } })
  return NextResponse.json({ items, unread })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  let sid = req.cookies.get(CART_COOKIE)?.value
  if (!sid) sid = `n_${Date.now()}`
  const { type, title, body, link } = (await req.json()) as { type: string; title: string; body: string; link?: string }
  const n = await db.notification.create({
    data: { userId, sessionId: sid, type, title, body, link },
  })
  const res = NextResponse.json({ success: true, id: n.id })
  if (!req.cookies.get(CART_COOKIE)?.value) {
    res.cookies.set(CART_COOKIE, sid, { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30, path: '/' })
  }
  return res
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  const all = searchParams.get('all')
  if (all === 'true') {
    await db.notification.updateMany({ where: scope(req, userId), data: { read: true } })
  } else if (id) {
    await db.notification.updateMany({ where: { id, ...scope(req, userId) }, data: { read: true } })
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (id) {
    await db.notification.deleteMany({ where: { id, ...scope(req, userId) } })
  } else {
    await db.notification.deleteMany({ where: scope(req, userId) })
  }
  return NextResponse.json({ success: true })
}
