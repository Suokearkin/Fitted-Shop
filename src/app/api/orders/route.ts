import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { CART_COOKIE } from '@/lib/cart-session'

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email: string
      fullName: string
      address: string
      city: string
      zip: string
      country: string
      items: Array<{ name: string; size: string; color?: string; qty: number; price: number }>
      total: number
    }
    const { email, fullName, address, city, zip, country, items, total } = body
    if (!email || !fullName || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const session = await getServerSession(authOptions)
    const userId = (session?.user as { id?: string } | undefined)?.id || null

    const order = await db.order.create({
      data: {
        email,
        fullName,
        address: address || '',
        city: city || '',
        zip: zip || '',
        country: country || '',
        total,
        status: 'PAID',
        itemsJson: JSON.stringify(items),
        userId,
      },
    })

    // Clear the cart (scoped to user if logged in, else session)
    const sid = req.cookies.get(CART_COOKIE)?.value || ''
    if (userId) {
      await db.cartItem.deleteMany({ where: { userId } })
    } else if (sid) {
      await db.cartItem.deleteMany({ where: { sessionId: sid, userId: null } })
    }
    return NextResponse.json({ success: true, orderId: order.id })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
