import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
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

export async function GET(req: NextRequest) {
  const res = NextResponse.next()
  const sid = ensureSession(req, res)
  const items = await db.cartItem.findMany({
    where: { sessionId: sid },
    include: { product: true },
    orderBy: { createdAt: 'asc' },
  })

  const payload = items.map((i) => ({
    id: i.id,
    size: i.size,
    qty: i.qty,
    product: {
      ...i.product,
      colors: i.product.colors.split(','),
      sizes: i.product.sizes.split(','),
      images: i.product.images.split(','),
    },
  }))

  const response = NextResponse.json({ items: payload, sessionId: sid })
  // Forward the cookie set header
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) response.headers.set('set-cookie', setCookie)
  return response
}

export async function POST(req: NextRequest) {
  const res = NextResponse.next()
  const sid = ensureSession(req, res)
  const body = await req.json()
  const { productId, size, qty = 1 } = body as {
    productId: string
    size: string
    qty?: number
  }

  if (!productId || !size) {
    return NextResponse.json({ error: 'productId and size are required' }, { status: 400 })
  }

  // Upsert cart item
  const existing = await db.cartItem.findFirst({
    where: { sessionId: sid, productId, size },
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
      data: { sessionId: sid, productId, size, qty },
      include: { product: true },
    })
  }

  const response = NextResponse.json({
    success: true,
    item: {
      id: item.id,
      size: item.size,
      qty: item.qty,
      product: {
        ...item.product,
        colors: item.product.colors.split(','),
        sizes: item.product.sizes.split(','),
        images: item.product.images.split(','),
      },
    },
  })
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) response.headers.set('set-cookie', setCookie)
  return response
}

export async function PATCH(req: NextRequest) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  const body = await req.json()
  const { id, qty } = body as { id: string; qty: number }

  if (qty <= 0) {
    await db.cartItem.deleteMany({ where: { id, sessionId: sid } })
  } else {
    await db.cartItem.updateMany({ where: { id, sessionId: sid }, data: { qty } })
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const sid = req.cookies.get(CART_COOKIE)?.value || ''
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (id) {
    await db.cartItem.deleteMany({ where: { id, sessionId: sid } })
  } else {
    await db.cartItem.deleteMany({ where: { sessionId: sid } })
  }
  return NextResponse.json({ success: true })
}
