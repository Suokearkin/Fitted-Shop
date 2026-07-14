import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { checkCamRapidPayTransaction } from '@/lib/camrapidpay'
import { decrementStockForOrder } from '@/lib/inventory'

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  let body: Record<string, unknown>
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const reference = String(body.reference || '')
  if (!reference) return NextResponse.json({ error: 'Missing reference' }, { status: 400 })

  const payment = await db.payment.findUnique({ where: { tranId: reference }, include: { order: true } })
  if (!payment) return NextResponse.json({ error: 'Unknown transaction' }, { status: 404 })

  // Idempotency: CamRapidPay retries failed deliveries up to 5 times.
  if (payment.status !== 'PENDING') {
    return NextResponse.json({ received: true, note: 'Already processed' })
  }

  const callbackStatus = String(body.status || '').toLowerCase()
  if (callbackStatus !== 'success') {
    return NextResponse.json({ received: true, note: 'No actionable status yet' })
  }

  // CamRapidPay's webhook has no documented signature scheme — never trust the
  // body alone. Confirm against the check-transaction endpoint before finalizing.
  const check = await checkCamRapidPayTransaction(reference)
  if (check.status !== 'Success') {
    console.error(`[camrapidpay webhook] status mismatch for ${reference}: webhook=success check=${check.status}`)
    return NextResponse.json({ received: true, note: 'Pending manual review' })
  }

  const order = payment.order

  await db.payment.update({
    where: { id: payment.id },
    data: {
      status: 'PAID',
      paymentTime: new Date(),
      rawCallbackJson: rawBody,
    },
  })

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

  // Stock is only ever committed once payment is confirmed.
  const orderItems: Array<{ productId?: string; qty: number }> = JSON.parse(order.itemsJson)
  await decrementStockForOrder(orderItems)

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

  return NextResponse.json({ received: true })
}
