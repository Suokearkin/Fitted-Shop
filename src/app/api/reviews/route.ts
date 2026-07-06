import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('productId')
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })
  const reviews = await db.productReview.findMany({
    where: { productId },
    orderBy: { helpful: 'desc' },
  })
  return NextResponse.json({ reviews })
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    const userId = (session?.user as { id?: string } | undefined)?.id || null
    const body = (await req.json()) as {
      productId: string
      authorName: string
      rating: number
      title?: string
      body: string
      sizeFeedback?: string
      comfort?: number
      material?: number
    }
    const { productId, authorName, rating, title, body: reviewBody, sizeFeedback, comfort, material } = body
    if (!productId || !authorName || !reviewBody || !rating) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }
    const review = await db.productReview.create({
      data: {
        productId,
        userId,
        authorName,
        rating,
        title: title || '',
        body: reviewBody,
        sizeFeedback: sizeFeedback || null,
        comfort: comfort || null,
        material: material || null,
        verified: !!userId,
      },
    })
    // Update product aggregate
    const all = await db.productReview.findMany({ where: { productId } })
    const avg = all.reduce((s, r) => s + r.rating, 0) / all.length
    await db.product.update({
      where: { id: productId },
      data: { rating: Math.round(avg * 10) / 10, reviews: all.length },
    })
    return NextResponse.json({ success: true, id: review.id })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const review = await db.productReview.update({ where: { id }, data: { helpful: { increment: 1 } } })
  return NextResponse.json({ success: true, helpful: review.helpful })
}
