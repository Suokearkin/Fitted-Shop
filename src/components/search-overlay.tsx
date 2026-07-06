'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, TrendingUp, Clock, ArrowRight } from 'lucide-react'
import type { Product, ViewKey } from '@/lib/types'
import { formatPrice } from '@/lib/format'
import { ColorDot, EmptyState } from '@/components/ui-primitives'
import { useWishlist } from '@/components/wishlist-provider'

const TRENDING = ['CULTURE HOODIE', 'APSARA TEE', 'CARGO PANTS', 'FW26', 'LIMITED']
const POPULAR_CATEGORIES = [
  { label: 'Tops', view: 'collection' as ViewKey, category: 'TOPS' },
  { label: 'Bottoms', view: 'collection' as ViewKey, category: 'BOTTOMS' },
  { label: 'Outerwear', view: 'collection' as ViewKey, category: 'OUTERWEAR' },
  { label: 'Accessories', view: 'collection' as ViewKey, category: 'ACCESSORIES' },
]

const RECENT_KEY = 'fitted_recent_searches'

interface SearchOverlayProps {
  open: boolean
  onClose: () => void
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey, category?: string) => void
  products: Product[]
}

export function SearchOverlay({ open, onClose, onOpenProduct, onNavigate, products }: SearchOverlayProps) {
  const [q, setQ] = React.useState('')
  const [recent, setRecent] = React.useState<string[]>([])
  const [activePreview, setActivePreview] = React.useState<Product | null>(null)
  const { has } = useWishlist()

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY)
      if (raw) setRecent(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [])

  const results = React.useMemo(() => {
    if (!q.trim()) return []
    const lower = q.toLowerCase()
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          p.category.toLowerCase().includes(lower) ||
          (p.collection || '').toLowerCase().includes(lower) ||
          p.description.toLowerCase().includes(lower) ||
          p.colors.some((c) => c.toLowerCase().includes(lower))
      )
      .slice(0, 6)
  }, [q, products])

  React.useEffect(() => {
    if (results.length > 0) setActivePreview(results[0])
    else setActivePreview(null)
  }, [results])

  function saveRecent(term: string) {
    if (!term.trim()) return
    const next = [term, ...recent.filter((r) => r !== term)].slice(0, 5)
    setRecent(next)
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  function clearRecent() {
    setRecent([])
    localStorage.removeItem(RECENT_KEY)
  }

  function submit(term: string) {
    setQ(term)
    saveRecent(term)
  }

  function openProduct(slug: string) {
    saveRecent(q)
    onClose()
    setQ('')
    onOpenProduct(slug)
  }

  // Close on Escape
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
            className="fixed left-1/2 top-0 z-[65] w-full max-w-3xl -translate-x-1/2 bg-background border-b border-border shadow-2xl max-h-[100dvh] overflow-y-auto scrollbar-thin"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-border sticky top-0 bg-background">
              <Search className="h-5 w-5 text-muted-foreground" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search FITTED® — pieces, collections, colors"
                className="flex-1 bg-transparent text-base focus:outline-none placeholder:text-muted-foreground"
              />
              <button onClick={onClose} aria-label="Close search" className="p-1.5 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid md:grid-cols-[1fr_220px]">
              {/* Left: results / suggestions */}
              <div className="p-5 md:border-r md:border-border">
                {/* Empty state */}
                {!q.trim() ? (
                  <div className="space-y-6">
                    {recent.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" /> Recent
                          </h4>
                          <button onClick={clearRecent} className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground">
                            Clear
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {recent.map((r) => (
                            <button
                              key={r}
                              onClick={() => submit(r)}
                              className="px-3 py-1.5 text-xs tracking-[0.05em] border border-border hover:border-foreground transition-colors rounded-full"
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <h4 className="flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-muted-foreground mb-3">
                        <TrendingUp className="h-3.5 w-3.5" /> Trending
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {TRENDING.map((t) => (
                          <button
                            key={t}
                            onClick={() => submit(t)}
                            className="px-3 py-1.5 text-xs font-medium tracking-[0.05em] border border-border hover:border-foreground transition-colors rounded-full"
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-3">
                        Popular Categories
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {POPULAR_CATEGORIES.map((c) => (
                          <button
                            key={c.label}
                            onClick={() => {
                              onClose()
                              onNavigate(c.view, c.category)
                            }}
                            className="flex items-center justify-between px-4 py-3 border border-border hover:border-foreground transition-colors text-sm font-medium"
                          >
                            {c.label}
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : results.length === 0 ? (
                  <EmptyState
                    icon={Search}
                    title="No results found"
                    message={`We couldn't find anything for "${q}". Try a different term or browse the collection.`}
                    actionLabel="Browse Collection"
                    onAction={() => {
                      onClose()
                      onNavigate('collection')
                    }}
                  />
                ) : (
                  <div>
                    <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-3">
                      {results.length} {results.length === 1 ? 'result' : 'results'}
                    </p>
                    <ul>
                      {results.map((p) => (
                        <li key={p.id}>
                          <button
                            onMouseEnter={() => setActivePreview(p)}
                            onClick={() => openProduct(p.slug)}
                            className="w-full flex items-center gap-4 px-3 py-2.5 hover:bg-secondary/50 rounded-lg transition-colors text-left group"
                          >
                            <img src={p.images[0]} alt={p.name} className="h-12 w-10 object-cover bg-muted rounded" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate">{p.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {p.category}
                                {p.collection ? ` · ${p.collection}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {p.colors.slice(0, 3).map((c) => (
                                <ColorDot key={c} color={c} size={12} />
                              ))}
                            </div>
                            <span className="text-sm font-semibold whitespace-nowrap">{formatPrice(p.price)}</span>
                            {has(p.id) && <span className="h-1.5 w-1.5 rounded-full bg-foreground" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right: instant preview (desktop) */}
              <div className="hidden md:block p-5 bg-secondary/20">
                {activePreview ? (
                  <div>
                    <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-3">Preview</p>
                    <button
                      onClick={() => openProduct(activePreview.slug)}
                      className="block w-full text-left group"
                    >
                      <div className="aspect-[4/5] overflow-hidden bg-muted rounded-lg">
                        <img
                          src={activePreview.images[0]}
                          alt={activePreview.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-3 text-sm font-semibold truncate">{activePreview.name}</p>
                      <p className="text-xs text-muted-foreground">{activePreview.category}</p>
                      <p className="mt-1 text-sm font-bold">{formatPrice(activePreview.price)}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs tracking-[0.1em] uppercase font-semibold">
                        View Product <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-center">
                    <p className="text-xs text-muted-foreground">Start typing to preview a product.</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
