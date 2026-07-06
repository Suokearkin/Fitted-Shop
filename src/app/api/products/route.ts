import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

function serialize(p: Record<string, unknown>) {
  return {
    ...p,
    colors: (p.colors as string).split(','),
    sizes: (p.sizes as string).split(','),
    images: (p.images as string).split(','),
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const collection = searchParams.get('collection')
  const featured = searchParams.get('featured')
  const bestSeller = searchParams.get('bestSeller')
  const trending = searchParams.get('trending')
  const newArrival = searchParams.get('newArrival')
  const slug = searchParams.get('slug')
  const ids = searchParams.get('ids')
  const sort = searchParams.get('sort')

  if (slug) {
    const product = await db.product.findUnique({ where: { slug } })
    if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(serialize(product as unknown as Record<string, unknown>))
  }

  if (ids) {
    const idArr = ids.split(',').filter(Boolean)
    const products = await db.product.findMany({ where: { id: { in: idArr } } })
    return NextResponse.json(products.map((p) => serialize(p as unknown as Record<string, unknown>)))
  }

  const where: Record<string, unknown> = {}
  if (category && category !== 'ALL') where.category = category
  if (collection && collection !== 'ALL') where.collection = collection
  if (featured === 'true') where.featured = true
  if (bestSeller === 'true') where.bestSeller = true
  if (trending === 'true') where.trending = true
  if (newArrival === 'true') where.newArrival = true

  let orderBy: Record<string, string> = { createdAt: 'desc' }
  if (sort === 'price-asc') orderBy = { price: 'asc' }
  else if (sort === 'price-desc') orderBy = { price: 'desc' }
  else if (sort === 'best-selling') orderBy = { reviews: 'desc' }
  else if (sort === 'rating') orderBy = { rating: 'desc' }

  const products = await db.product.findMany({ where, orderBy })
  return NextResponse.json(products.map((p) => serialize(p as unknown as Record<string, unknown>)))
}
