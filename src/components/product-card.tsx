'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Star, Heart, Plus } from 'lucide-react'
import { toast } from 'sonner'
import type { Product } from '@/lib/types'
import { formatPrice } from '@/lib/format'
import { StockIndicator } from '@/components/ui-primitives'
import { useWishlist } from '@/components/wishlist-provider'
import { productImageSrc, handleProductImageError } from '@/lib/image'

interface ProductCardProps {
  product: Product
  index?: number
  onOpen: (slug: string) => void
  onQuickAdd?: (product: Product) => void
}

const BADGE_STYLES: Record<string, string> = {
  NEW: 'bg-foreground text-background',
  LIMITED: 'bg-foreground text-background',
  BESTSELLER: 'bg-foreground text-background',
  SALE: 'bg-foreground text-background',
}

export function ProductCard({ product, index = 0, onOpen, onQuickAdd }: ProductCardProps) {
  const { has, toggle, loading } = useWishlist()
  const wishlisted = has(product.id)
  const onSale = product.compareAtPrice && product.compareAtPrice > product.price
  const discountPct = onSale
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0

  async function handleWishlist(e: React.MouseEvent) {
    e.stopPropagation()
    const result = await toggle(product.id)
    if (result === 'added') toast.success('Saved to Wishlist')
    else if (result === 'removed') toast.success('Removed from Wishlist')
    else if (result === 'error') toast.error('Could not update your wishlist. Please try again.')
    // 'gated' → auth modal opened by provider; no toast needed
  }

  function handleQuickAdd(e: React.MouseEvent) {
    e.stopPropagation()
    if (onQuickAdd) onQuickAdd(product)
    else onOpen(product.slug)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.3) }}
      className="group relative"
    >
      <div
        onClick={() => onOpen(product.slug)}
        className="block w-full text-left cursor-pointer"
        role="button"
        tabIndex={0}
        aria-label={product.name}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onOpen(product.slug)
          }
        }}
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          <img
            src={productImageSrc(product.images, 0)}
            alt={product.name}
            onError={handleProductImageError}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          {product.images[1] && (
            <img
              src={productImageSrc(product.images, 1)}
              alt={product.name}
              onError={handleProductImageError}
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.badge && (
              <span
                className={`px-2 py-1 text-[10px] tracking-[0.1em] font-bold ${
                  BADGE_STYLES[product.badge] || 'bg-foreground text-background'
                }`}
              >
                {product.badge}
              </span>
            )}
            {onSale && (
              <span className="px-2 py-1 text-[10px] tracking-[0.1em] font-bold bg-brand-accent text-black">
                -{discountPct}%
              </span>
            )}
          </div>

          {/* Wishlist */}
          <button
            onClick={handleWishlist}
            disabled={loading}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center transition-all ${
              wishlisted
                ? 'bg-foreground text-background'
                : 'bg-background/85 backdrop-blur text-foreground hover:bg-background opacity-0 group-hover:opacity-100'
            }`}
          >
            <motion.span
              key={wishlisted ? 'filled' : 'empty'}
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="flex items-center justify-center"
            >
              <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
            </motion.span>
          </button>

          {/* Quick add */}
          {product.inStock && (
            <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
              <button
                onClick={handleQuickAdd}
                className="w-full h-10 flex items-center justify-center gap-2 bg-background text-foreground text-xs font-semibold tracking-[0.1em] uppercase hover:bg-foreground hover:text-background transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Quick Add
              </button>
            </div>
          )}

          {/* Sold out overlay */}
          {!product.inStock && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <span className="text-xs tracking-[0.15em] uppercase font-bold">Sold Out</span>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight truncate">{product.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {product.category}
              {product.collection ? ` · ${product.collection}` : ''}
            </p>
            <div className="flex items-center gap-1 mt-1">
              <Star className="h-3 w-3 fill-foreground text-foreground" />
              <span className="text-[11px] text-muted-foreground">
                {product.rating.toFixed(1)} ({product.reviews})
              </span>
            </div>
            <div className="mt-1.5">
              <StockIndicator qty={product.stockQty} />
            </div>
          </div>
          <div className="text-right whitespace-nowrap">
            <span className="text-sm font-bold">{formatPrice(product.price)}</span>
            {onSale && (
              <span className="block text-[11px] text-muted-foreground line-through">
                {formatPrice(product.compareAtPrice!)}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
