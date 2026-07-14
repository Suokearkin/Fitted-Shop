import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { createCamRapidPayTransaction, CAMRAPIDPAY_PAYMENT_METHOD } from '@/lib/camrapidpay'

/** Deterministic reference per order so a retry after a QR timeout reuses the
 * same reference instead of creating a duplicate Payment row. CamRapidPay's
 * docs claim a 50-char limit, but references beyond ~25 chars fail with a
 * generic "Failed to generate KHQR" error (confirmed against the live API) —
 * so this uses the bare order id (a cuid, already <=25 chars) with no prefix. */
function referenceFromOrderId(orderId: string): string {
  return orderId.slice(0, 25)
}

export async function POST(req: NextRequest) {
  try {
    const { orderId } = (await req.json()) as { orderId: string }
    if (!orderId) return NextResponse.json({ error: 'orderId is required' }, { status: 400 })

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

    const reference = referenceFromOrderId(order.id)
    const appUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'

    const result = await createCamRapidPayTransaction({
      reference,
      amount: order.total,
      successUrl: `${appUrl}/?paymentResult=success&orderId=${order.id}`,
      webhookUrl: `${appUrl}/api/payments/camrapidpay/webhook`,
    })

    if (result.mode === 'error') {
      return NextResponse.json({ error: result.message }, { status: 502 })
    }

    const existingPayment = await db.payment.findUnique({ where: { tranId: reference } })
    if (existingPayment) {
      await db.payment.update({
        where: { tranId: reference },
        data: { rawCreateResponse: JSON.stringify(result.raw) },
      })
    } else {
      await db.payment.create({
        data: {
          orderId: order.id,
          tranId: reference,
          merchantId: 'camrapidpay',
          paymentMethod: CAMRAPIDPAY_PAYMENT_METHOD,
          status: 'PENDING',
          amount: order.total,
          currency: order.currency,
          rawCreateResponse: JSON.stringify(result.raw),
        },
      })
    }

    return NextResponse.json({
      mode: 'qr',
      qrImage: result.qrImage,
      paymentUrl: result.paymentUrl,
      billNumber: result.billNumber,
      expiresIn: result.expiresIn,
    })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
