'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { SlidersHorizontal } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { Button } from '@/components/ui/button'
import type { Product, ViewKey } from '@/lib/types'

interface CollectionViewProps {
  products: Product[]
  initialCategory?: string
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey, category?: string) => void
}

const CATEGORIES = ['ALL', 'TOPS', 'BOTTOMS', 'OUTERWEAR', 'ACCESSORIES'] as const

export function CollectionView({
  products,
  initialCategory,
  onOpenProduct,
}: CollectionViewProps) {
  const [category, setCategory] = React.useState<string>(initialCategory || 'ALL')
  const [sort, setSort] = React.useState<'featured' | 'low' | 'high'>('featured')

  React.useEffect(() => {
    if (initialCategory) setCategory(initialCategory)
  }, [initialCategory])

  const filtered = React.useMemo(() => {
    let list = category === 'ALL' ? products : products.filter((p) => p.category === category)
    if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'featured') {
      list = [...list].sort(
        (a, b) => Number(b.featured) - Number(a.featured) || b.reviews - a.reviews
      )
    }
    return list
  }, [products, category, sort])

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs tracking-ultra text-muted-foreground mb-2">FW26 / COLLECTION</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight">ALL PRODUCTS</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Limited runs. Premium fabrics. Built for culture — once it&apos;s gone, it&apos;s gone.
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="sticky top-[60px] z-30 bg-background/90 backdrop-blur border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hidden -mx-1 px-1">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs tracking-ultra font-medium transition-colors ${
                  category === c
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="bg-transparent text-xs tracking-ultra font-medium border border-border px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
            >
              <option value="featured">FEATURED</option>
              <option value="low">PRICE: LOW → HIGH</option>
              <option value="high">PRICE: HIGH → LOW</option>
            </select>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs tracking-ultra text-muted-foreground mb-6">
            {filtered.length} {filtered.length === 1 ? 'ITEM' : 'ITEMS'}
          </p>
          {filtered.length === 0 ? (
            <div className="py-24 text-center">
              <p className="text-lg font-semibold mb-2">No products in this category</p>
              <p className="text-sm text-muted-foreground mb-6">
                Try a different filter or browse the full collection.
              </p>
              <Button onClick={() => setCategory('ALL')} variant="outline" className="tracking-ultra">
                VIEW ALL
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {filtered.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} onOpen={onOpenProduct} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
