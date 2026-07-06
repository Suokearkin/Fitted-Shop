import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const where = category ? { category } : {}
  const items = await db.helpArticle.findMany({ where, orderBy: { order: 'asc' } })
  return NextResponse.json({ items })
}
