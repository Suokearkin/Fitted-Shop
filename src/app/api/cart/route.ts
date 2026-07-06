import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { CART_COOKIE } from '@/lib/cart-session'

function ensureSession(req: NextRequest, res: NextResponse) {
  let sid = req.cookies.get(CART_COOKIE)?.value
  if (!sid) {
    sid = `cart_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    res.cookies.set(CART_COOKIE, sid, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    })
  }
  return sid
}

// Build the where-clause for a user's cart lines.
// Logged-in users use userId; guests fall back to sessionId.
function cartWhere(sid: string, userId: string | null) {
  return userId ? { userId } : { sessionId: sid, userId: null }
}

function serialize(item: {
  id: string
  size: string
  color: string
  qty: number
  product: Record<string, unknown> & { colors: string; sizes: string; images: string }
}) {
  return {
    id: item.id,
    size: item.size,
    color: item.color,
    qty: item.qty,
    product: {
      ...item.product,
      colors: item.product.colors.split(','),
      sizes: item.product.sizes.split(','),
      images: item.product.images.split(','),
    } as unknown,
  }
}

export async function GET(req: NextRequest) {
  const res = NextResponse.next()
  const sid = ensureSession(req, res)
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null

  const items = await db.cartItem.findMany({
    where: cartWhere(sid, userId),
    include: { product: true },
    orderBy: { createdAt: 'asc' },
  })

  const payload = items.map((i) => serialize(i))

  const response = NextResponse.json({ items: payload, sessionId: sid })
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) response.headers.set('set-cookie', setCookie)
  return response
}

export async function POST(req: NextRequest) {
  const res = NextResponse.next()
  const sid = ensureSession(req, res)
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null

  const body = await req.json()
  const { productId, size, color = '', qty = 1 } = body as {
    productId: string
    size: string
    color?: string
    qty?: number
  }

  if (!productId || !size) {
    return NextResponse.json({ error: 'productId and size are required' }, { status: 400 })
  }

  // Upsert: same product + size + color
  const existing = await db.cartItem.findFirst({
    where: { ...cartWhere(sid, userId), productId, size, color },
  })
  let item
  if (existing) {
    item = await db.cartItem.update({
      where: { id: existing.id },
      data: { qty: existing.qty + qty },
      include: { product: true },
    })
  } else {
    item = await db.cartItem.create({
      data: { sessionId: sid, userId, productId, size, color, qty },
      include: { product: true },
    })
  }

  const response = NextResponse.json({ success: true, item: serialize(item) })
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) response.headers.set('set-cookie', setCookie)
  return response
}

export async function PATCH(req: NextRequest) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const body = await req.json()
  const { id, qty } = body as { id: string; qty: number }

  // Scope by either userId or sessionId to prevent cross-user edits
  if (qty <= 0) {
    await db.cartItem.deleteMany({ where: { id, ...cartWhere(sid, userId) } })
  } else {
    await db.cartItem.updateMany({ where: { id, ...cartWhere(sid, userId) }, data: { qty } })
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (id) {
    await db.cartItem.deleteMany({ where: { id, ...cartWhere(sid, userId) } })
  } else {
    await db.cartItem.deleteMany({ where: cartWhere(sid, userId) })
  }
  return NextResponse.json({ success: true })
}

// Merge a guest cart into the user's cart on login.
export async function PUT(req: NextRequest) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }
  // Move guest items to user
  const guestItems = await db.cartItem.findMany({
    where: { sessionId: sid, userId: null },
  })
  for (const g of guestItems) {
    const existing = await db.cartItem.findFirst({
      where: { userId, productId: g.productId, size: g.size, color: g.color },
    })
    if (existing) {
      await db.cartItem.update({
        where: { id: existing.id },
        data: { qty: existing.qty + g.qty },
      })
      await db.cartItem.delete({ where: { id: g.id } })
    } else {
      await db.cartItem.update({
        where: { id: g.id },
        data: { userId },
      })
    }
  }
  return NextResponse.json({ success: true, merged: guestItems.length })
}
