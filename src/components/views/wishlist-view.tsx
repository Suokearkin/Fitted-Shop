'use client'

import * as React from 'react'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import { useWishlist } from '@/components/wishlist-provider'
import { useCart } from '@/components/cart-provider'
import { EmptyState, ProductCardSkeleton } from '@/components/ui-primitives'
import { ProductCard as ProductCardReal } from '@/components/product-card'
import type { Product, ViewKey } from '@/lib/types'

interface WishlistViewProps {
  products: Product[]
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey) => void
}

export function WishlistView({ products, onOpenProduct, onNavigate }: WishlistViewProps) {
  const { ids, count, toggleAuthenticated } = useWishlist()
  const { add } = useCart()
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const t = setTimeout(() => setLoading(false), 200)
    return () => clearTimeout(t)
  }, [])

  const items = products.filter((p) => ids.includes(p.id))

  async function moveToCart(product: Product) {
    try {
      const { merged } = await add(product.id, product.sizes[0] || 'M', 1)
      toast.success(merged ? 'Cart Updated' : `${product.name} moved to cart`)
    } catch {
      toast.error('Could not add this item to your cart. Please try again.')
    }
  }

  async function removeFromWishlist(product: Product) {
    const result = await toggleAuthenticated(product.id)
    if (result === 'removed') toast.success('Removed from Wishlist')
    else if (result === 'error') toast.error('Could not update your wishlist. Please try again.')
  }

  return (
    <div className="animate-fade-in">
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2">Saved</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight">WISHLIST</h1>
          <p className="mt-3 text-sm text-muted-foreground">{count} saved {count === 1 ? 'piece' : 'pieces'}</p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Your wishlist is empty"
              message="Tap the heart on any product to save it here for later."
              actionLabel="Explore Collection"
              onAction={() => onNavigate('collection')}
            />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {items.map((p, i) => (
                <div key={p.id} className="space-y-2">
                  <ProductCardReal product={p} index={i} onOpen={onOpenProduct} onQuickAdd={moveToCart} />
                  <button
                    onClick={() => removeFromWishlist(p)}
                    className="w-full text-[11px] tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground transition-colors py-1.5"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
