import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'

async function requireUser() {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as { id?: string } | undefined)?.id || null
  return userId
}

export async function GET() {
  const userId = await requireUser()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const items = await db.paymentMethod.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const userId = await requireUser()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = (await req.json()) as { brand: string; last4: string; holder: string; expiry: string; isDefault?: boolean }
  if (body.isDefault) {
    await db.paymentMethod.updateMany({ where: { userId }, data: { isDefault: false } })
  }
  const pm = await db.paymentMethod.create({ data: { ...body, userId } })
  return NextResponse.json({ success: true, id: pm.id })
}

export async function DELETE(req: NextRequest) {
  const userId = await requireUser()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await db.paymentMethod.deleteMany({ where: { id, userId } })
  return NextResponse.json({ success: true })
}
