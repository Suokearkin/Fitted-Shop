import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import {
  createPaywayTransaction,
  tranIdFromOrderId,
  PAYWAY_PAYMENT_OPTIONS,
  type PaywayPaymentOption,
} from '@/lib/payway'

export async function POST(req: NextRequest) {
  try {
    const { orderId, paymentOption } = (await req.json()) as {
      orderId: string
      paymentOption: PaywayPaymentOption
    }

    if (!orderId || !PAYWAY_PAYMENT_OPTIONS.includes(paymentOption)) {
      return NextResponse.json({ error: 'orderId and a valid paymentOption are required' }, { status: 400 })
    }

    const order = await db.order.findUnique({ where: { id: orderId } })
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    if (order.userId) {
      const session = await getServerSession(authOptions)
      const userId = (session?.user as { id?: string } | undefined)?.id || null
      if (userId !== order.userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    if (!['PENDING', 'AWAITING_PAYMENT'].includes(order.status)) {
      return NextResponse.json({ error: 'Order is not awaiting payment' }, { status: 409 })
    }

    const items: Array<{ name: string; size: string; qty: number; price: number }> = JSON.parse(
      order.itemsJson
    )
    const [firstName, ...lastNameParts] = order.fullName.split(' ')
    const tranId = tranIdFromOrderId(order.id)
    const appUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'

    const result = await createPaywayTransaction({
      tranId,
      amount: order.total,
      currency: order.currency === 'KHR' ? 'KHR' : 'USD',
      items: items.map((i) => ({ name: `${i.name} (${i.size})`, quantity: i.qty, price: i.price })),
      customer: {
        firstName,
        lastName: lastNameParts.join(' ') || undefined,
        email: order.email,
        phone: order.phone || undefined,
      },
      paymentOption,
      returnUrl: `${appUrl}/api/payments/payway/webhook`,
      cancelUrl: `${appUrl}/?paymentResult=cancelled&orderId=${order.id}`,
      continueSuccessUrl: `${appUrl}/?paymentResult=success&orderId=${order.id}`,
    })

    if (result.mode === 'error') {
      return NextResponse.json({ error: result.message }, { status: 502 })
    }

    // tranId is deterministic per order, so a customer retrying payment (e.g. after a QR
    // timeout) re-hits this same tranId — update the existing pending row instead of a
    // second insert, which would otherwise fail on the tranId unique constraint.
    const existingPayment = await db.payment.findUnique({ where: { tranId } })
    if (existingPayment) {
      await db.payment.update({
        where: { tranId },
        data: { rawCreateResponse: JSON.stringify(result) },
      })
    } else {
      await db.payment.create({
        data: {
          orderId: order.id,
          tranId,
          merchantId: process.env.ABA_PAYWAY_MERCHANT_ID || '',
          paymentMethod: paymentOption,
          status: 'PENDING',
          amount: order.total,
          currency: order.currency,
          rawCreateResponse: JSON.stringify(result),
        },
      })
    }

    if (result.mode === 'redirect_form') {
      return NextResponse.json({ mode: 'redirect_form', actionUrl: result.actionUrl, fields: result.fields })
    }
    return NextResponse.json({
      mode: 'qr',
      qrImage: result.qrImage,
      checkoutQrUrl: result.checkoutQrUrl,
      qrString: result.qrString,
      abapayDeeplink: result.abapayDeeplink,
    })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
