import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireBackofficeApi } from '@/lib/admin'

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING_REVIEW: ['APPROVED', 'REJECTED'],
  APPROVED: ['REFUNDED'],
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireBackofficeApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const refund = await db.refund.findUnique({ where: { id }, include: { order: true, payment: true } })
  if (!refund) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(refund)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireBackofficeApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const reviewerId = (session.user as { id?: string }).id || null

  const { id } = await params
  const { status, adminNotes } = (await req.json()) as { status: string; adminNotes?: string }

  const refund = await db.refund.findUnique({ where: { id } })
  if (!refund) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const allowedNext = ALLOWED_TRANSITIONS[refund.status] || []
  if (!allowedNext.includes(status)) {
    return NextResponse.json(
      { error: `Cannot move a ${refund.status} refund directly to ${status}` },
      { status: 409 }
    )
  }

  if (status === 'REFUNDED') {
    // Manual v1 workflow: no live ABA refund API call — we flip statuses ourselves.
    const [updatedRefund] = await db.$transaction([
      db.refund.update({
        where: { id },
        data: {
          status: 'REFUNDED',
          refundedAmount: refund.requestedAmount,
          adminNotes: adminNotes ?? refund.adminNotes,
        },
      }),
      db.order.update({
        where: { id: refund.orderId },
        data: { status: 'REFUNDED', paymentStatus: 'REFUNDED' },
      }),
      ...(refund.paymentId
        ? [db.payment.update({ where: { id: refund.paymentId }, data: { status: 'REFUNDED' } })]
        : []),
    ])
    return NextResponse.json(updatedRefund)
  }

  const updated = await db.refund.update({
    where: { id },
    data: {
      status,
      adminNotes: adminNotes ?? refund.adminNotes,
      reviewedByUserId: reviewerId,
      reviewedAt: new Date(),
    },
  })
  return NextResponse.json(updated)
}
