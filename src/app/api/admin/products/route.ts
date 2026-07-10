import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdminApi } from '@/lib/admin'
import { PRODUCT_CATEGORIES, PRODUCT_FITS, PRODUCT_BADGES, PRODUCT_SIZES, LOW_STOCK_THRESHOLD, validateSlugFormat } from '@/lib/product-options'
import { parsePagination, paginatedResponse } from '@/lib/pagination'

export async function GET(req: NextRequest) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')
  const category = searchParams.get('category')
  const collection = searchParams.get('collection')
  const stockStatus = searchParams.get('stockStatus') // IN_STOCK | OUT_OF_STOCK | LOW_STOCK
  const { page, limit, skip } = parsePagination(searchParams)

  const where = {
    ...(q ? { OR: [{ name: { contains: q } }, { slug: { contains: q } }] } : {}),
    ...(category ? { category } : {}),
    ...(collection ? { collection } : {}),
    ...(stockStatus === 'OUT_OF_STOCK' ? { inStock: false } : {}),
    ...(stockStatus === 'IN_STOCK' ? { inStock: true } : {}),
    ...(stockStatus === 'LOW_STOCK' ? { inStock: true, stockQty: { lte: LOW_STOCK_THRESHOLD, gt: 0 } } : {}),
  }

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ])
  return NextResponse.json(paginatedResponse(products, total, page, limit))
}

export async function POST(req: NextRequest) {
  const session = await requireAdminApi()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const {
    name, slug, description, price, compareAtPrice, category, collection, fit, color,
    material, care, modelInfo, sizes, images, badge,
    bestSeller, trending, newArrival, featured, inStock, stockQty,
  } = body

  if (!name || !slug || !description || !price || !category || !fit || !sizes || !images) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  if (!PRODUCT_CATEGORIES.includes(category)) {
    return NextResponse.json(
      { error: `Category must be one of: ${PRODUCT_CATEGORIES.join(', ')}` },
      { status: 400 }
    )
  }
  if (!PRODUCT_FITS.includes(fit)) {
    return NextResponse.json({ error: `Fit must be one of: ${PRODUCT_FITS.join(', ')}` }, { status: 400 })
  }
  if (badge && !PRODUCT_BADGES.includes(badge)) {
    return NextResponse.json({ error: `Badge must be one of: ${PRODUCT_BADGES.join(', ')}` }, { status: 400 })
  }
  if (!(Number(price) > 0)) {
    return NextResponse.json({ error: 'Price must be a positive number' }, { status: 400 })
  }
  if (stockQty != null && Number(stockQty) < 0) {
    return NextResponse.json({ error: 'Stock quantity cannot be negative' }, { status: 400 })
  }
  const sizeList = String(sizes).split(',').map((s) => s.trim()).filter(Boolean)
  if (sizeList.length === 0 || !sizeList.every((s) => PRODUCT_SIZES.includes(s as never))) {
    return NextResponse.json(
      { error: `Sizes must be a non-empty selection from: ${PRODUCT_SIZES.join(', ')}` },
      { status: 400 }
    )
  }

  const slugCheck = validateSlugFormat(slug)
  if (!slugCheck.ok) return NextResponse.json({ error: slugCheck.error }, { status: 400 })

  const existing = await db.product.findUnique({ where: { slug } })
  if (existing) {
    return NextResponse.json({ error: `Slug "${slug}" is already in use` }, { status: 409 })
  }

  try {
    const product = await db.product.create({
      data: {
        name, slug, description, price: Number(price),
        compareAtPrice: compareAtPrice != null ? Number(compareAtPrice) : null,
        category, collection: collection || null, fit, color: color || null,
        material: material || null, care: care || null, modelInfo: modelInfo || null,
        sizes, images, badge: badge || null,
        bestSeller: !!bestSeller, trending: !!trending, newArrival: !!newArrival,
        featured: !!featured, inStock: inStock ?? true,
        stockQty: stockQty != null ? Number(stockQty) : 50,
      },
    })
    return NextResponse.json(product, { status: 201 })
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: `Slug "${slug}" is already in use` }, { status: 409 })
    }
    throw e
  }
}
