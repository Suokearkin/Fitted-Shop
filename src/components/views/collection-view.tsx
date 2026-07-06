'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { SlidersHorizontal, X, ChevronDown } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import { Button } from '@/components/ui/button'
import { ColorDot, EmptyState, ProductGridSkeleton } from '@/components/ui-primitives'
import type { Product, ViewKey } from '@/lib/types'
import { formatPrice } from '@/lib/format'

interface CollectionViewProps {
  products: Product[]
  initialCategory?: string
  initialCollection?: string
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey, category?: string) => void
}

const CATEGORIES = ['ALL', 'TOPS', 'BOTTOMS', 'OUTERWEAR', 'ACCESSORIES'] as const
const COLLECTIONS = ['ALL', 'FW26', 'CORE'] as const
const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE'] as const

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'best-selling' | 'rating' | 'new'

const SORT_LABELS: Record<SortKey, string> = {
  featured: 'Featured',
  'price-asc': 'Price: Low → High',
  'price-desc': 'Price: High → Low',
  'best-selling': 'Best Selling',
  rating: 'Top Rated',
  new: 'New Arrivals',
}

// Hero/section chips for curated collections
const SECTIONS = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New Arrival' },
  { key: 'best', label: 'Best Seller' },
  { key: 'trending', label: 'Trending' },
  { key: 'limited', label: 'Limited Drop' },
] as const

export function CollectionView({
  products,
  initialCategory,
  initialCollection,
  onOpenProduct,
}: CollectionViewProps) {
  const [category, setCategory] = React.useState<string>(initialCategory || 'ALL')
  const [collection, setCollection] = React.useState<string>(initialCollection || 'ALL')
  const [section, setSection] = React.useState<string>('all')
  const [sort, setSort] = React.useState<SortKey>('featured')
  const [priceMax, setPriceMax] = React.useState<number>(150)
  const [colors, setColors] = React.useState<string[]>([])
  const [sizes, setSizes] = React.useState<string[]>([])
  const [inStockOnly, setInStockOnly] = React.useState(false)
  const [showFilters, setShowFilters] = React.useState(false)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (initialCategory) setCategory(initialCategory)
    if (initialCollection) setCollection(initialCollection)
  }, [initialCategory, initialCollection])

  // Simulate skeleton on first load
  React.useEffect(() => {
    setLoading(true)
    const t = setTimeout(() => setLoading(false), 350)
    return () => clearTimeout(t)
  }, [section, category, collection])

  // All available colors
  const allColors = React.useMemo(() => {
    const set = new Set<string>()
    products.forEach((p) => p.colors.forEach((c) => set.add(c)))
    return Array.from(set)
  }, [products])

  const filtered = React.useMemo(() => {
    let list = products.slice()
    if (category !== 'ALL') list = list.filter((p) => p.category === category)
    if (collection !== 'ALL') list = list.filter((p) => p.collection === collection)
    if (section === 'new') list = list.filter((p) => p.newArrival)
    if (section === 'best') list = list.filter((p) => p.bestSeller)
    if (section === 'trending') list = list.filter((p) => p.trending)
    if (section === 'limited') list = list.filter((p) => p.badge === 'LIMITED')
    if (inStockOnly) list = list.filter((p) => p.inStock && p.stockQty > 0)
    list = list.filter((p) => p.price <= priceMax)
    if (colors.length) list = list.filter((p) => p.colors.some((c) => colors.includes(c)))
    if (sizes.length) list = list.filter((p) => p.sizes.some((s) => sizes.includes(s)))
    // Sort
    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        list.sort((a, b) => b.price - a.price)
        break
      case 'best-selling':
        list.sort((a, b) => b.reviews - a.reviews)
        break
      case 'rating':
        list.sort((a, b) => b.rating - a.rating)
        break
      case 'new':
        list.sort((a, b) => Number(b.newArrival) - Number(a.newArrival))
        break
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.reviews - a.reviews)
    }
    return list
  }, [products, category, collection, section, inStockOnly, priceMax, colors, sizes, sort])

  const activeFilterCount =
    (category !== 'ALL' ? 1 : 0) +
    (collection !== 'ALL' ? 1 : 0) +
    colors.length +
    sizes.length +
    (inStockOnly ? 1 : 0) +
    (priceMax < 150 ? 1 : 0)

  function clearAll() {
    setCategory('ALL')
    setCollection('ALL')
    setColors([])
    setSizes([])
    setInStockOnly(false)
    setPriceMax(150)
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2">FW26 / COLLECTION</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight">ALL PRODUCTS</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Limited runs. Premium fabrics. Built for culture — once it&apos;s gone, it&apos;s gone.
          </p>
        </div>
      </section>

      {/* Section chips */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-1 overflow-x-auto scrollbar-hidden">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => setSection(s.key)}
              className={`whitespace-nowrap px-4 py-1.5 text-xs tracking-[0.1em] uppercase font-medium transition-colors rounded-full border ${
                section === s.key
                  ? 'bg-foreground text-background border-foreground'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {/* Toolbar */}
      <section className="sticky top-[60px] z-30 bg-background/90 backdrop-blur border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            onClick={() => setShowFilters((s) => !s)}
            className="flex items-center gap-2 text-xs tracking-[0.1em] uppercase font-medium"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="h-5 min-w-5 px-1 rounded-full bg-foreground text-background text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
          <p className="hidden sm:block text-xs tracking-[0.1em] uppercase text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? 'ITEM' : 'ITEMS'}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs tracking-[0.1em] uppercase text-muted-foreground hidden sm:inline">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="bg-transparent text-xs tracking-[0.1em] uppercase font-medium border border-border px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
            >
              {Object.entries(SORT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Filters panel */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="border-b border-border overflow-hidden"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Category */}
            <div>
              <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-3">Category</h4>
              <div className="space-y-2">
                {CATEGORIES.map((c) => (
                  <label key={c} className="flex items-center gap-2 cursor-pointer text-sm">
                    <input
                      type="radio"
                      name="category"
                      checked={category === c}
                      onChange={() => setCategory(c)}
                      className="accent-foreground"
                    />
                    <span className={category === c ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                      {c === 'ALL' ? 'All Categories' : c}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Collection */}
            <div>
              <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-3">Collection</h4>
              <div className="space-y-2">
                {COLLECTIONS.map((c) => (
                  <label key={c} className="flex items-center gap-2 cursor-pointer text-sm">
                    <input
                      type="radio"
                      name="collection"
                      checked={collection === c}
                      onChange={() => setCollection(c)}
                      className="accent-foreground"
                    />
                    <span className={collection === c ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                      {c === 'ALL' ? 'All Collections' : c}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price + availability */}
            <div>
              <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-3">Price</h4>
              <input
                type="range"
                min={20}
                max={150}
                step={5}
                value={priceMax}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className="w-full accent-foreground"
              />
              <p className="text-xs text-muted-foreground mt-1">Up to {formatPrice(priceMax)}</p>
              <label className="flex items-center gap-2 cursor-pointer text-sm mt-4">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="accent-foreground"
                />
                <span className="text-muted-foreground">In stock only</span>
              </label>
            </div>

            {/* Colors + Sizes */}
            <div>
              <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-3">Color</h4>
              <div className="flex flex-wrap gap-2 mb-5">
                {allColors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColors((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))}
                    className={`rounded-full transition-all ${colors.includes(c) ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : 'ring-1 ring-border'}`}
                    title={c}
                  >
                    <ColorDot color={c} size={22} />
                  </button>
                ))}
              </div>
              <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-3">Size</h4>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSizes((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))}
                    className={`min-w-9 h-9 px-2 text-xs font-medium border transition-colors ${
                      sizes.includes(s) ? 'bg-foreground text-background border-foreground' : 'border-border hover:border-foreground'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between pt-3 border-t border-border">
              <button onClick={clearAll} className="text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground">
                Clear all
              </button>
              <Button onClick={() => setShowFilters(false)} size="sm" className="tracking-[0.1em] h-9">
                Show {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Grid */}
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={SlidersHorizontal}
              title="No products match"
              message="Try adjusting your filters or browse the full collection."
              actionLabel="Clear Filters"
              onAction={clearAll}
            />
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
