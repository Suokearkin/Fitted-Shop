import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const featured = searchParams.get('featured')
  const slug = searchParams.get('slug')

  if (slug) {
    const product = await db.product.findUnique({ where: { slug } })
    if (!product) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    return NextResponse.json({
      ...product,
      colors: product.colors.split(','),
      sizes: product.sizes.split(','),
      images: product.images.split(','),
    })
  }

  const where: Record<string, unknown> = {}
  if (category && category !== 'ALL') where.category = category
  if (featured === 'true') where.featured = true

  const products = await db.product.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(
    products.map((p) => ({
      ...p,
      colors: p.colors.split(','),
      sizes: p.sizes.split(','),
      images: p.images.split(','),
    }))
  )
}
