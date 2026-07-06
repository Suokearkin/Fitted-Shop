'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import type { Product } from '@/lib/types'
import { formatPrice } from '@/lib/format'

interface ProductCardProps {
  product: Product
  index?: number
  onOpen: (slug: string) => void
}

const BADGE_STYLES: Record<string, string> = {
  NEW: 'bg-foreground text-background',
  LIMITED: 'bg-brand-accent text-black',
  BESTSELLER: 'bg-foreground text-background',
}

export function ProductCard({ product, index = 0, onOpen }: ProductCardProps) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.3) }}
      onClick={() => onOpen(product.slug)}
      className="group block text-left"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        <img
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt={product.name}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        {product.badge && (
          <span
            className={`absolute top-3 left-3 px-2 py-1 text-[10px] tracking-ultra font-bold ${
              BADGE_STYLES[product.badge] || 'bg-foreground text-background'
            }`}
          >
            {product.badge}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <span className="inline-block bg-background text-foreground px-4 py-2 text-xs tracking-ultra font-semibold">
            QUICK VIEW
          </span>
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold tracking-tight truncate">{product.name}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{product.category}</p>
          <div className="flex items-center gap-1 mt-1">
            <Star className="h-3 w-3 fill-foreground text-foreground" />
            <span className="text-[11px] text-muted-foreground">
              {product.rating.toFixed(1)} ({product.reviews})
            </span>
          </div>
        </div>
        <span className="text-sm font-bold whitespace-nowrap">{formatPrice(product.price)}</span>
      </div>
    </motion.button>
  )
}
