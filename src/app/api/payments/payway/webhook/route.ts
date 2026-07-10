import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPaywayWebhookSignature, checkPaywayTransactionStatus } from '@/lib/payway'
import { decrementStockForOrder } from '@/lib/inventory'

const PAID_STATUSES = ['APPROVED']
const FAILED_STATUSES = ['DECLINED']
const CANCELLED_STATUSES = ['CANCELLED']

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  let body: Record<string, unknown>
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!verifyPaywayWebhookSignature(req.headers, body)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  const tranId = String(body.tran_id || '')
  if (!tranId) return NextResponse.json({ error: 'Missing tran_id' }, { status: 400 })

  const payment = await db.payment.findUnique({ where: { tranId }, include: { order: true } })
  if (!payment) return NextResponse.json({ error: 'Unknown transaction' }, { status: 404 })

  // Idempotency: already processed, PayWay may retry callbacks.
  if (payment.status !== 'PENDING') {
    return NextResponse.json({ success: true, note: 'Already processed' })
  }

  const order = payment.order
  const callbackStatus = String(body.status || '')

  let finalStatus: 'PAID' | 'FAILED' | 'CANCELLED' | null = null
  if (PAID_STATUSES.includes(callbackStatus)) {
    // Defense in depth: don't trust the webhook claim alone, cross-check with PayWay.
    const check = await checkPaywayTransactionStatus(tranId)
    if (check.paymentStatus === 'APPROVED') {
      finalStatus = 'PAID'
    } else {
      // Disagreement between webhook and check-transaction — log for manual review,
      // leave payment PENDING rather than guessing.
      console.error(`[payway webhook] status mismatch for ${tranId}: webhook=APPROVED check=${check.paymentStatus}`)
      return NextResponse.json({ success: true, note: 'Pending manual review' })
    }
  } else if (FAILED_STATUSES.includes(callbackStatus)) {
    finalStatus = 'FAILED'
  } else if (CANCELLED_STATUSES.includes(callbackStatus)) {
    finalStatus = 'CANCELLED'
  } else {
    return NextResponse.json({ success: true, note: 'No actionable status yet' })
  }

  await db.payment.update({
    where: { id: payment.id },
    data: {
      status: finalStatus,
      apv: typeof body.apv === 'string' ? body.apv : undefined,
      paymentTime: finalStatus === 'PAID' ? new Date() : undefined,
      rawCallbackJson: rawBody,
    },
  })

  if (finalStatus === 'PAID') {
    const FULFILLMENT_ORDER = ['PENDING', 'AWAITING_PAYMENT', 'PROCESSING', 'SHIPPED', 'DELIVERED']
    const processingIndex = FULFILLMENT_ORDER.indexOf('PROCESSING')
    const trackingJson = order.trackingJson ? JSON.parse(order.trackingJson) : []
    const now = new Date().toISOString()
    const updatedTracking = trackingJson.map((step: { status: string; done: boolean; at: string | null }) => {
      const stepIndex = FULFILLMENT_ORDER.indexOf(step.status)
      const done = stepIndex !== -1 && stepIndex <= processingIndex
      return { ...step, done, at: done ? step.at || now : null }
    })

    await db.order.update({
      where: { id: order.id },
      data: { status: 'PROCESSING', paymentStatus: 'PAID', trackingJson: JSON.stringify(updatedTracking) },
    })

    // Stock is only ever committed once payment is confirmed — never for pending/failed/cancelled orders.
    const orderItems: Array<{ productId?: string; qty: number }> = JSON.parse(order.itemsJson)
    await decrementStockForOrder(orderItems)

    // Now that payment is confirmed: clear the cart and send the "confirmed" notification
    // (both were deliberately deferred from /api/orders — see comment there).
    const metadata = order.metadataJson ? JSON.parse(order.metadataJson) : {}
    if (order.userId) {
      await db.cartItem.deleteMany({ where: { userId: order.userId } })
    } else if (metadata.cartSessionId) {
      await db.cartItem.deleteMany({ where: { sessionId: metadata.cartSessionId, userId: null } })
    }

    await db.notification.create({
      data: {
        userId: order.userId,
        type: 'ORDER',
        title: 'Payment received',
        body: `Order #${order.id.slice(-8).toUpperCase()} is confirmed — we're preparing your pieces.`,
        link: 'orders',
      },
    })
  } else {
    const trackingJson = order.trackingJson ? JSON.parse(order.trackingJson) : []
    const label = finalStatus.charAt(0) + finalStatus.slice(1).toLowerCase()
    const withTerminalMarker = JSON.stringify([
      ...trackingJson,
      { status: finalStatus, label, at: new Date().toISOString(), done: true, terminal: true },
    ])

    await db.order.update({
      where: { id: order.id },
      data: { status: finalStatus, paymentStatus: finalStatus, trackingJson: withTerminalMarker },
    })

    if (order.userId) {
      await db.notification.create({
        data: {
          userId: order.userId,
          type: 'ORDER',
          title: 'Payment failed',
          body: `Order #${order.id.slice(-8).toUpperCase()} — payment was not completed. You can retry checkout.`,
          link: 'orders',
        },
      })
    }
  }

  return NextResponse.json({ success: true })
}
