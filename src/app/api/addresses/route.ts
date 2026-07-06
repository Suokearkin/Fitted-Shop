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
  const items = await db.address.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const userId = await requireUser()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = (await req.json()) as {
    label: string
    fullName: string
    phone: string
    country: string
    province: string
    district: string
    commune: string
    street: string
    postalCode?: string
    isDefault?: boolean
  }
  if (body.isDefault) {
    await db.address.updateMany({ where: { userId }, data: { isDefault: false } })
  }
  const addr = await db.address.create({ data: { ...body, userId } })
  return NextResponse.json({ success: true, id: addr.id })
}

export async function PATCH(req: NextRequest) {
  const userId = await requireUser()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const body = (await req.json()) as Partial<{
    label: string
    fullName: string
    phone: string
    country: string
    province: string
    district: string
    commune: string
    street: string
    postalCode: string
    isDefault: boolean
  }>
  if (body.isDefault) {
    await db.address.updateMany({ where: { userId }, data: { isDefault: false } })
  }
  await db.address.updateMany({ where: { id, userId }, data: body })
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const userId = await requireUser()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await db.address.deleteMany({ where: { id, userId } })
  return NextResponse.json({ success: true })
}
