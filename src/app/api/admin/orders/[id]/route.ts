import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireBackofficeApi } from '@/lib/admin'
import { restoreStockForOrder } from '@/lib/inventory'

const FULFILLMENT_ORDER = ['PENDING', 'AWAITING_PAYMENT', 'PROCESSING', 'SHIPPED', 'DELIVERED']
const TERMINAL_STATUSES = ['CANCELLED', 'FAILED', 'REFUNDED']
const FULFILLMENT_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  AWAITING_PAYMENT: 'Awaiting Payment',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
}

type TrackingStep = { status: string; label: string; at: string | null; done: boolean; terminal?: boolean }

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireBackofficeApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const order = await db.order.findUnique({
    where: { id },
    include: {
      payments: { orderBy: { createdAt: 'desc' } },
      refunds: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({
    ...order,
    items: JSON.parse(order.itemsJson),
    tracking: order.trackingJson ? JSON.parse(order.trackingJson) : [],
    metadata: order.metadataJson ? JSON.parse(order.metadataJson) : {},
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireBackofficeApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const { status } = (await req.json()) as { status: string }
  const isTerminal = TERMINAL_STATUSES.includes(status)
  if (!isTerminal && !FULFILLMENT_ORDER.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const order = await db.order.findUnique({ where: { id } })
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (TERMINAL_STATUSES.includes(order.status)) {
    return NextResponse.json({ error: 'Order is already in a terminal status' }, { status: 409 })
  }

  const now = new Date().toISOString()
  const existingTracking: TrackingStep[] = order.trackingJson ? JSON.parse(order.trackingJson) : []

  let trackingJson: string
  if (isTerminal) {
    trackingJson = JSON.stringify([
      ...existingTracking,
      { status, label: status.charAt(0) + status.slice(1).toLowerCase(), at: now, done: true, terminal: true },
    ])
  } else {
    if (
      ['PROCESSING', 'SHIPPED', 'DELIVERED'].includes(status) &&
      order.paymentStatus !== 'PAID'
    ) {
      return NextResponse.json(
        { error: 'Cannot progress fulfillment before payment is confirmed' },
        { status: 409 }
      )
    }
    const newIndex = FULFILLMENT_ORDER.indexOf(status)
    trackingJson = JSON.stringify(
      existingTracking.map((step) => {
        const stepIndex = FULFILLMENT_ORDER.indexOf(step.status)
        if (stepIndex === -1) return step // leave any terminal markers untouched
        const done = stepIndex <= newIndex
        return { ...step, done, at: done ? step.at || now : null }
      })
    )
  }

  const updated = await db.order.update({
    where: { id },
    data: { status, trackingJson },
  })

  // Stock was only ever committed once payment was confirmed (order moved to PROCESSING).
  // Cancelling before it ships means those units were never fulfilled — give them back.
  if (status === 'CANCELLED' && order.paymentStatus === 'PAID' && order.status === 'PROCESSING') {
    const orderItems: Array<{ productId?: string; qty: number }> = JSON.parse(order.itemsJson)
    await restoreStockForOrder(orderItems)
  }

  if (updated.userId) {
    const label = isTerminal
      ? status.charAt(0) + status.slice(1).toLowerCase()
      : FULFILLMENT_LABELS[status] || status
    await db.notification.create({
      data: {
        userId: updated.userId,
        type: 'ORDER',
        title: 'Order status updated',
        body: `Order #${updated.id.slice(-8).toUpperCase()} is now ${label.toLowerCase()}.`,
        link: 'orders',
      },
    })
  }

  return NextResponse.json(updated)
}
