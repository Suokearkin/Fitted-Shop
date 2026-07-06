import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { CART_COOKIE } from '@/lib/cart-session'

function scope(req: NextRequest, userId: string | null) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  return userId ? { userId } : { sessionId: sid, userId: null }
}

function serialize(p: Record<string, unknown>) {
  return {
    ...p,
    colors: (p.colors as string).split(','),
    sizes: (p.sizes as string).split(','),
    images: (p.images as string).split(','),
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const items = await db.wishlist.findMany({
    where: scope(req, userId),
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({
    items: items.map((i) => ({ id: i.id, product: serialize(i.product as unknown as Record<string, unknown>) })),
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  let sid = req.cookies.get(CART_COOKIE)?.value
  if (!sid) sid = `wl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  const { productId } = (await req.json()) as { productId: string }
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const where = userId ? { userId, productId } : { sessionId: sid, productId }
  const existing = await db.wishlist.findFirst({ where })
  if (existing) {
    await db.wishlist.delete({ where: { id: existing.id } })
    const res = NextResponse.json({ success: true, action: 'removed' })
    if (!req.cookies.get(CART_COOKIE)?.value) {
      res.cookies.set(CART_COOKIE, sid, { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30, path: '/' })
    }
    return res
  }
  await db.wishlist.create({ data: { userId, sessionId: sid, productId } })
  const res = NextResponse.json({ success: true, action: 'added' })
  if (!req.cookies.get(CART_COOKIE)?.value) {
    res.cookies.set(CART_COOKIE, sid, { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30, path: '/' })
  }
  return res
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (id) {
    await db.wishlist.deleteMany({ where: { id, ...scope(req, userId) } })
  } else {
    await db.wishlist.deleteMany({ where: scope(req, userId) })
  }
  return NextResponse.json({ success: true })
}
