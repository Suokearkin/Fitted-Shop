import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'

// Used by the checkout view to poll for an async PayWay payment result, and by
// the root page to reconstruct a confirmation/failed/cancelled screen after
// PayWay redirects the browser back via continue_success_url/cancel_url.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await db.order.findUnique({ where: { id } })
  if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (order.userId) {
    const session = await getServerSession(authOptions)
    const userId = (session?.user as { id?: string } | undefined)?.id || null
    if (userId !== order.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  }

  const metadata = order.metadataJson ? JSON.parse(order.metadataJson) : {}
  return NextResponse.json({
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
    email: order.email,
    fullName: order.fullName,
    total: order.total,
    currency: order.currency,
    paymentMethod: order.paymentMethod,
    deliveryMethod: order.deliveryMethod,
    estimatedDelivery: metadata.estimatedDelivery || null,
    items: JSON.parse(order.itemsJson),
  })
}
