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
      phone?: string
      // Legacy address fields (kept for backward compat)
      address?: string
      city?: string
      zip?: string
      country?: string
      // New structured address
      province?: string
      district?: string
      commune?: string
      streetAddress?: string
      postalCode?: string
      deliveryNotes?: string
      saveAddress?: boolean
      // Checkout options
      deliveryMethod?: string
      paymentMethod?: string
      discountCode?: string
      discountAmount?: number
      currency?: string
      estimatedDelivery?: string
      items: Array<{ name: string; size: string; color?: string; qty: number; price: number }>
      total: number
    }
    const {
      email,
      fullName,
      phone,
      address,
      city,
      zip,
      country,
      province,
      district,
      commune,
      streetAddress,
      postalCode,
      deliveryNotes,
      saveAddress,
      deliveryMethod,
      paymentMethod,
      discountCode,
      discountAmount,
      currency,
      estimatedDelivery,
      items,
      total,
    } = body

    if (!email || !fullName || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const session = await getServerSession(authOptions)
    const userId = (session?.user as { id?: string } | undefined)?.id || null

    const metadataJson = JSON.stringify({
      province,
      district,
      commune,
      streetAddress,
      postalCode,
      deliveryNotes,
      saveAddress,
      estimatedDelivery,
    })

    const trackingJson = JSON.stringify([
      { status: 'CONFIRMED', label: 'Order Confirmed', at: new Date().toISOString(), done: true },
      { status: 'PREPARING', label: 'Preparing', at: null, done: false },
      { status: 'PACKED', label: 'Packed', at: null, done: false },
      { status: 'SHIPPED', label: 'Shipped', at: null, done: false },
      { status: 'DELIVERED', label: 'Delivered', at: null, done: false },
    ])

    const order = await db.order.create({
      data: {
        email,
        fullName,
        address: streetAddress || address || '',
        city: province || city || '',
        zip: postalCode || zip || '',
        country: country || '',
        total,
        status: 'CONFIRMED',
        itemsJson: JSON.stringify(items),
        userId,
        phone: phone || null,
        deliveryMethod: deliveryMethod || null,
        paymentMethod: paymentMethod || null,
        discountCode: discountCode || null,
        discountAmount: discountAmount || 0,
        currency: currency || 'USD',
        metadataJson,
        trackingJson,
      },
    })

    // Create an order-confirmed notification
    const sid = req.cookies.get(CART_COOKIE)?.value || ''
    await db.notification.create({
      data: {
        userId,
        sessionId: sid || null,
        type: 'ORDER',
        title: 'Order confirmed',
        body: `Order #${order.id.slice(-8).toUpperCase()} — we're preparing your pieces.`,
        link: 'orders',
      },
    })

    // Clear the cart (scoped to user if logged in, else session)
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
