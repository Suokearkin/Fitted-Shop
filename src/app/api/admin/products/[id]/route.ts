import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminApi } from '@/lib/admin'
import { PRODUCT_CATEGORIES, PRODUCT_FITS, PRODUCT_BADGES, validateSlugFormat } from '@/lib/product-options'

const EDITABLE_FIELDS = [
  'name', 'slug', 'description', 'price', 'compareAtPrice', 'category', 'collection',
  'fit', 'material', 'care', 'modelInfo', 'sizes', 'images', 'badge',
  'bestSeller', 'trending', 'newArrival', 'featured', 'inStock', 'stockQty',
] as const

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const product = await db.product.findUnique({ where: { id } })
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(product)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const data: Record<string, unknown> = {}
  for (const key of EDITABLE_FIELDS) {
    if (key in body) data[key] = body[key]
  }
  if (data.price != null) data.price = Number(data.price)
  if (data.compareAtPrice != null) data.compareAtPrice = Number(data.compareAtPrice)
  if (data.stockQty != null) data.stockQty = Number(data.stockQty)

  if (data.category != null && !PRODUCT_CATEGORIES.includes(data.category as never)) {
    return NextResponse.json(
      { error: `Category must be one of: ${PRODUCT_CATEGORIES.join(', ')}` },
      { status: 400 }
    )
  }
  if (data.fit != null && !PRODUCT_FITS.includes(data.fit as never)) {
    return NextResponse.json({ error: `Fit must be one of: ${PRODUCT_FITS.join(', ')}` }, { status: 400 })
  }
  if (data.badge && !PRODUCT_BADGES.includes(data.badge as never)) {
    return NextResponse.json({ error: `Badge must be one of: ${PRODUCT_BADGES.join(', ')}` }, { status: 400 })
  }

  if (typeof data.slug === 'string') {
    const slugCheck = validateSlugFormat(data.slug)
    if (!slugCheck.ok) return NextResponse.json({ error: slugCheck.error }, { status: 400 })

    const existing = await db.product.findUnique({ where: { slug: data.slug } })
    if (existing && existing.id !== id) {
      return NextResponse.json({ error: `Slug "${data.slug}" is already in use` }, { status: 409 })
    }
  }

  try {
    const product = await db.product.update({ where: { id }, data })
    return NextResponse.json(product)
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: 'Slug is already in use' }, { status: 409 })
    }
    throw e
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  await db.product.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
