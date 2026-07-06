'use client'

import * as React from 'react'
import { motion } from 'framer-motion'

// Skeleton block with subtle shimmer
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`bg-muted/60 dark:bg-muted/30 ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(90deg, transparent, var(--muted), transparent)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.4s infinite',
      }}
    />
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="aspect-[4/5] w-full" />
      <Skeleton className="h-3 w-3/4" />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-4 w-1/4" />
    </div>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  )
}

// Empty state with illustration, message, action
export function EmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  message: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center text-center py-20 px-6"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-secondary/40">
        <Icon className="h-7 w-7 text-muted-foreground" />
      </div>
      <h3 className="mt-5 text-xl font-bold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground leading-relaxed">{message}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 inline-flex h-11 items-center justify-center bg-foreground px-6 text-sm font-semibold uppercase tracking-[0.1em] text-background hover:bg-foreground/90 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  )
}

// Color dot helper
export function ColorDot({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <span
      title={color}
      className="inline-block rounded-full border border-black/10 dark:border-white/15"
      style={{ width: size, height: size, backgroundColor: colorHex(color) }}
    />
  )
}

export function colorHex(name: string): string {
  const map: Record<string, string> = {
    Black: '#0a0a0a',
    Charcoal: '#2b2b2b',
    'Off-White': '#f3efe7',
    Cream: '#efe8d8',
    Sand: '#d4c4a4',
    Olive: '#5a5c3a',
    Slate: '#4a4e57',
    White: '#ffffff',
  }
  return map[name] || '#999999'
}

// Stock badge
export function StockIndicator({ qty }: { qty: number }) {
  if (qty === 0) {
    return <span className="text-[10px] tracking-[0.1em] uppercase text-muted-foreground">Sold out</span>
  }
  if (qty <= 5) {
    return <span className="text-[10px] tracking-[0.1em] uppercase text-foreground">Only {qty} left</span>
  }
  return <span className="text-[10px] tracking-[0.1em] uppercase text-muted-foreground">In stock</span>
}
