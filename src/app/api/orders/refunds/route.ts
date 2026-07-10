import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'

const REFUND_REASONS = ['WRONG_SIZE', 'WRONG_ITEM', 'DAMAGED', 'DEFECTIVE', 'CHANGED_MIND', 'OTHER']

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })

  const { orderId, reason, customerNotes } = (await req.json()) as {
    orderId: string
    reason: string
    customerNotes?: string
  }

  if (!orderId || !REFUND_REASONS.includes(reason)) {
    return NextResponse.json({ error: 'orderId and a valid reason are required' }, { status: 400 })
  }

  const order = await db.order.findUnique({ where: { id: orderId } })
  if (!order || order.userId !== userId) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }
  if (order.paymentStatus !== 'PAID') {
    return NextResponse.json({ error: 'Only paid orders can be refunded' }, { status: 409 })
  }

  const existing = await db.refund.findFirst({
    where: { orderId, status: { not: 'REJECTED' } },
  })
  if (existing) {
    return NextResponse.json({ error: 'A refund request already exists for this order' }, { status: 409 })
  }

  const payment = await db.payment.findFirst({
    where: { orderId, status: 'PAID' },
    orderBy: { createdAt: 'desc' },
  })

  const refund = await db.refund.create({
    data: {
      orderId,
      paymentId: payment?.id,
      userId,
      reason,
      customerNotes: customerNotes || null,
      requestedAmount: order.total,
    },
  })
  return NextResponse.json(refund, { status: 201 })
}
