import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email: string
      fullName: string
      address: string
      city: string
      zip: string
      country: string
      items: Array<{ name: string; size: string; qty: number; price: number }>
      total: number
    }
    const { email, fullName, address, city, zip, country, items, total } = body
    if (!email || !fullName || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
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
      },
    })
    // Clear the cart for this session
    const sid = req.cookies.get('fitted_cart')?.value
    if (sid) {
      await db.cartItem.deleteMany({ where: { sessionId: sid } })
    }
    return NextResponse.json({ success: true, orderId: order.id })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
