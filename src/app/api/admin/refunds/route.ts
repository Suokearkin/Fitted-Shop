import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireBackofficeApi } from '@/lib/admin'
import { parsePagination, paginatedResponse } from '@/lib/pagination'

export async function GET(req: NextRequest) {
  const session = await requireBackofficeApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const customer = searchParams.get('customer')
  const { page, limit, skip } = parsePagination(searchParams)

  const where = {
    ...(status ? { status } : {}),
    ...(customer
      ? { order: { OR: [{ email: { contains: customer } }, { fullName: { contains: customer } }] } }
      : {}),
  }

  const [total, refunds] = await Promise.all([
    db.refund.count({ where }),
    db.refund.findMany({
      where,
      include: { order: true, payment: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ])
  return NextResponse.json(paginatedResponse(refunds, total, page, limit))
}
