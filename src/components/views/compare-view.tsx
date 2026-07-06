'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { GitCompare, X, Check, Minus } from 'lucide-react'
import { EmptyState, ColorDot } from '@/components/ui-primitives'
import { formatPrice, fitLabel } from '@/lib/format'
import type { Product, ViewKey } from '@/lib/types'

const COMPARE_KEY = 'fitted_compare'

interface CompareViewProps {
  products: Product[]
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey) => void
}

export function CompareView({ products, onOpenProduct, onNavigate }: CompareViewProps) {
  const [ids, setIds] = React.useState<string[]>([])

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY)
      if (raw) setIds(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [])

  const items = products.filter((p) => ids.includes(p.id))

  function remove(id: string) {
    const next = ids.filter((x) => x !== id)
    setIds(next)
    localStorage.setItem(COMPARE_KEY, JSON.stringify(next))
  }

  const rows: { label: string; get: (p: Product) => React.ReactNode }[] = [
    { label: 'Price', get: (p) => <span className="font-bold">{formatPrice(p.price)}</span> },
    { label: 'Category', get: (p) => p.category },
    { label: 'Collection', get: (p) => p.collection || '—' },
    { label: 'Fit', get: (p) => fitLabel(p.fit) },
    { label: 'Material', get: (p) => p.material || '—' },
    {
      label: 'Colors',
      get: (p) => (
        <div className="flex items-center gap-1.5 justify-center">
          {p.colors.map((c) => <ColorDot key={c} color={c} size={14} />)}
        </div>
      ),
    },
    {
      label: 'Sizes',
      get: (p) => <span className="text-xs">{p.sizes.join(', ')}</span>,
    },
    {
      label: 'Rating',
      get: (p) => (
        <span>
          {p.rating.toFixed(1)} ({p.reviews})
        </span>
      ),
    },
    {
      label: 'Stock',
      get: (p) =>
        p.stockQty > 0 ? (
          <span className="inline-flex items-center gap-1 text-xs"><Check className="h-3 w-3" /> {p.stockQty} left</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Minus className="h-3 w-3" /> Sold out</span>
        ),
    },
  ]

  return (
    <div className="animate-fade-in">
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2">Compare</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight">COMPARE</h1>
          <p className="mt-3 text-sm text-muted-foreground">Side-by-side comparison of your selected pieces.</p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {items.length === 0 ? (
            <EmptyState
              icon={GitCompare}
              title="Nothing to compare yet"
              message="Add products to compare from the collection — see price, material, fit and more side by side."
              actionLabel="Browse Collection"
              onAction={() => onNavigate('collection')}
            />
          ) : (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="w-32 sm:w-40 p-3 text-left align-bottom text-xs tracking-[0.1em] uppercase text-muted-foreground">
                      Product
                    </th>
                    {items.map((p) => (
                      <th key={p.id} className="p-3 align-top min-w-[180px]">
                        <div className="relative">
                          <button
                            onClick={() => remove(p.id)}
                            className="absolute -top-1 -right-1 h-7 w-7 rounded-full border border-border flex items-center justify-center hover:bg-muted"
                            aria-label="Remove from compare"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => onOpenProduct(p.slug)} className="block w-full text-left group">
                            <div className="aspect-square overflow-hidden bg-muted mb-3">
                              <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                            </div>
                            <p className="text-sm font-semibold truncate">{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.category}</p>
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={row.label} className={i % 2 === 0 ? 'bg-secondary/20' : ''}>
                      <td className="p-3 text-xs tracking-[0.1em] uppercase text-muted-foreground font-semibold">
                        {row.label}
                      </td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 text-center text-sm">
                          {row.get(p)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

// Helper hook to add products to compare from elsewhere (e.g. product card)
export function useCompare() {
  const [ids, setIds] = React.useState<string[]>([])

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY)
      if (raw) setIds(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [])

  const toggle = React.useCallback((id: string) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 4)
      localStorage.setItem(COMPARE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  return { ids, toggle }
}
