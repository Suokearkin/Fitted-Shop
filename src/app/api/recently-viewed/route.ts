import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { CART_COOKIE } from '@/lib/cart-session'

function serialize(p: Record<string, unknown>) {
  return {
    ...p,
    colors: (p.colors as string).split(','),
    sizes: (p.sizes as string).split(','),
    images: (p.images as string).split(','),
  }
}

// GET recent views
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  const where = userId ? { userId } : { sessionId: sid, userId: null }
  const items = await db.recentlyViewed.findMany({
    where,
    include: { product: true },
    orderBy: { viewedAt: 'desc' },
    take: 8,
  })
  return NextResponse.json({ items: items.map((i) => serialize(i.product as unknown as Record<string, unknown>)) })
}

// POST a view
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  let sid = req.cookies.get(CART_COOKIE)?.value
  if (!sid) sid = `rv_${Date.now()}`
  const { productId } = (await req.json()) as { productId: string }
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  // Remove existing entry for this product then re-insert (so it moves to top)
  await db.recentlyViewed.deleteMany({ where: userId ? { userId, productId } : { sessionId: sid, productId } })
  await db.recentlyViewed.create({ data: { userId, sessionId: sid, productId } })
  // Keep only latest 8
  const all = await db.recentlyViewed.findMany({
    where: userId ? { userId } : { sessionId: sid, userId: null },
    orderBy: { viewedAt: 'desc' },
  })
  if (all.length > 8) {
    const toRemove = all.slice(8).map((r) => r.id)
    await db.recentlyViewed.deleteMany({ where: { id: { in: toRemove } } })
  }
  const res = NextResponse.json({ success: true })
  if (!req.cookies.get(CART_COOKIE)?.value) {
    res.cookies.set(CART_COOKIE, sid, { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30, path: '/' })
  }
  return res
}
