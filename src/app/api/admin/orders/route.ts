import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireBackofficeApi } from '@/lib/admin'
import { parsePagination, paginatedResponse } from '@/lib/pagination'

export async function GET(req: NextRequest) {
  const session = await requireBackofficeApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const orderId = searchParams.get('orderId')
  const email = searchParams.get('email') || searchParams.get('q') // `q` kept for back-compat
  const { page, limit, skip } = parsePagination(searchParams)

  const where = {
    ...(status ? { status } : {}),
    ...(email ? { email: { contains: email } } : {}),
    // Admin UI displays the last 8 chars of the id (uppercased) as the "Order ID" — match loosely.
    ...(orderId ? { id: { contains: orderId.trim().toLowerCase() } } : {}),
  }

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ])
  return NextResponse.json(paginatedResponse(orders, total, page, limit))
}
