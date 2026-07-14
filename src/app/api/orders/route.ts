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
      items: Array<{ productId?: string; name: string; size: string; qty: number; price: number }>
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

    // cartSessionId lets the (server-to-server, cookie-less) CamRapidPay webhook
    // clear a guest's cart later, once payment is confirmed.
    const cartSessionId = req.cookies.get(CART_COOKIE)?.value || null
    const metadataJson = JSON.stringify({
      province,
      district,
      commune,
      streetAddress,
      postalCode,
      deliveryNotes,
      saveAddress,
      estimatedDelivery,
      cartSessionId,
    })

    const trackingJson = JSON.stringify([
      { status: 'PENDING', label: 'Pending', at: new Date().toISOString(), done: true },
      { status: 'AWAITING_PAYMENT', label: 'Awaiting Payment', at: null, done: false },
      { status: 'PROCESSING', label: 'Processing', at: null, done: false },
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
        status: 'AWAITING_PAYMENT',
        paymentStatus: 'PENDING',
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

    // Note: the cart is NOT cleared here and no "confirmed" notification is sent yet —
    // payment hasn't happened. Both happen once the CamRapidPay webhook confirms payment
    // (see /api/payments/camrapidpay/webhook), so an abandoned/failed payment leaves the
    // cart intact for retry. (Cash on Delivery is the exception — the checkout view
    // clears the cart immediately since there's no payment step to wait for.)
    return NextResponse.json({ success: true, orderId: order.id })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
