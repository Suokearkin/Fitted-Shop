'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X } from 'lucide-react'
import type { Product, ViewKey } from '@/lib/types'
import { formatPrice } from '@/lib/format'

interface SearchDialogProps {
  open: boolean
  onClose: () => void
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey, category?: string) => void
}

export function SearchDialog({ open, onClose, onOpenProduct }: SearchDialogProps) {
  const [q, setQ] = React.useState('')
  const [results, setResults] = React.useState<Product[]>([])
  const [all, setAll] = React.useState<Product[]>([])

  React.useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then(setAll)
      .catch(() => {})
  }, [])

  React.useEffect(() => {
    if (!q) {
      setResults(all.slice(0, 4))
      return
    }
    const lower = q.toLowerCase()
    setResults(
      all.filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          p.category.toLowerCase().includes(lower) ||
          p.description.toLowerCase().includes(lower)
      )
    )
  }, [q, all])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed left-1/2 top-24 z-[60] w-[92%] max-w-xl -translate-x-1/2 bg-background border border-border shadow-2xl"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
              <Search className="h-5 w-5 text-muted-foreground" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search FITTED®"
                className="flex-1 bg-transparent text-base focus:outline-none placeholder:text-muted-foreground"
              />
              <button onClick={onClose} aria-label="Close search" className="p-1 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto scrollbar-thin">
              {results.length === 0 ? (
                <p className="px-5 py-8 text-sm text-muted-foreground text-center">
                  No results for &ldquo;{q}&rdquo;
                </p>
              ) : (
                <ul>
                  {results.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => {
                          onOpenProduct(p.slug)
                          onClose()
                        }}
                        className="w-full flex items-center gap-4 px-5 py-3 hover:bg-muted transition-colors text-left"
                      >
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="h-14 w-12 object-cover bg-muted"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.category}</p>
                        </div>
                        <span className="text-sm font-bold">{formatPrice(p.price)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
