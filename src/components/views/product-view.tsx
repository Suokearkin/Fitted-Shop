'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Star,
  Truck,
  RefreshCw,
  Gift,
  ChevronLeft,
  Minus,
  Plus,
  ShoppingBag,
  Zap,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/product-card'
import { useCart } from '@/components/cart-provider'
import type { Product, ViewKey } from '@/lib/types'
import { formatPrice, fitLabel } from '@/lib/format'

interface ProductViewProps {
  product: Product
  related: Product[]
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey) => void
  onOpenCart: () => void
}

const FIT_TABS: { key: Product['fit']; label: string; male: string; female: string }[] = [
  { key: 'SMALL', label: 'Small', male: 'Male: 188cm 6\'1" | Size: L', female: 'Female: 165cm 5\'5" | Size: XS' },
  { key: 'TRUE_TO_SIZE', label: 'True To Size', male: 'Male: 188cm 6\'1" | Size: M', female: 'Female: 165cm 5\'5" | Size: S' },
  { key: 'BAGGY', label: 'Baggy', male: 'Male: 188cm 6\'1" | Size: S', female: 'Female: 165cm 5\'5" | Size: XS' },
]

export function ProductView({
  product,
  related,
  onOpenProduct,
  onNavigate,
  onOpenCart,
}: ProductViewProps) {
  const [activeImg, setActiveImg] = React.useState(0)
  const [size, setSize] = React.useState<string>('')
  const [color, setColor] = React.useState<string>('')
  const [qty, setQty] = React.useState(1)
  const [activeFit, setActiveFit] = React.useState<Product['fit']>(product.fit)
  const [adding, setAdding] = React.useState(false)
  const { add } = useCart()

  React.useEffect(() => {
    setActiveImg(0)
    setSize('')
    setColor(product.colors[0] || '')
    setQty(1)
    setActiveFit(product.fit)
  }, [product.id, product.colors])

  async function handleAddToCart(buyNow = false) {
    if (!size) {
      toast.error('Please select a size')
      return
    }
    if (!color) {
      toast.error('Please select a color')
      return
    }
    setAdding(true)
    try {
      await add(product.id, size, color, qty)
      if (buyNow) {
        onOpenCart()
      } else {
        toast.success(`${product.name} (${color}, ${size}) added to cart`)
      }
    } finally {
      setAdding(false)
    }
  }

  const fitData = FIT_TABS.find((f) => f.key === activeFit) || FIT_TABS[1]

  return (
    <div className="animate-fade-in">
      {/* Breadcrumb */}
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 text-xs tracking-ultra text-muted-foreground">
          <button onClick={() => onNavigate('home')} className="hover:text-foreground">
            HOME
          </button>
          <span>/</span>
          <button onClick={() => onNavigate('collection')} className="hover:text-foreground">
            COLLECTION
          </button>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </div>
      </div>

      {/* Main */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Gallery */}
            <div>
              <motion.div
                key={activeImg}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="relative aspect-square overflow-hidden bg-muted"
              >
                <img
                  src={product.images[activeImg]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
                {product.badge && (
                  <span className="absolute top-4 left-4 px-2.5 py-1 text-[10px] tracking-ultra font-bold bg-foreground text-background">
                    {product.badge}
                  </span>
                )}
              </motion.div>
              {product.images.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImg(i)}
                      className={`aspect-square overflow-hidden bg-muted border-2 transition-colors ${
                        activeImg === i ? 'border-foreground' : 'border-transparent'
                      }`}
                    >
                      <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div>
              <p className="text-xs tracking-ultra text-muted-foreground mb-2">
                {product.category}
              </p>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{product.name}</h1>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < Math.round(product.rating)
                          ? 'fill-foreground text-foreground'
                          : 'text-muted-foreground'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  {product.rating.toFixed(1)} · {product.reviews} reviews
                </span>
              </div>
              <p className="mt-5 text-3xl font-black tracking-tight">{formatPrice(product.price)}</p>

              <p className="mt-5 text-sm text-muted-foreground leading-relaxed">
                {product.description}
              </p>

              {/* Colors */}
              <div className="mt-6">
                <p className="text-xs tracking-ultra text-muted-foreground mb-2">
                  COLOR: {color && <span className="text-foreground">{color}</span>}
                </p>
                <div className="flex items-center gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      title={c}
                      aria-label={`Select color ${c}`}
                      aria-pressed={color === c}
                      className={`relative h-8 w-8 rounded-full transition-all ${
                        color === c
                          ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                          : 'ring-1 ring-border hover:ring-foreground/50'
                      }`}
                      style={{ backgroundColor: colorHex(c) }}
                    />
                  ))}
                </div>
              </div>

              {/* Size selector */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs tracking-ultra text-muted-foreground">
                    SIZE: {size && <span className="text-foreground">{size}</span>}
                  </p>
                  <button className="text-xs tracking-ultra text-muted-foreground hover:text-foreground underline underline-offset-4">
                    SIZE CHART
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      className={`min-w-12 h-12 px-3 text-sm font-medium tracking-ultra border transition-all ${
                        size === s
                          ? 'bg-foreground text-background border-foreground'
                          : 'border-border hover:border-foreground'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Qty */}
              <div className="mt-6">
                <p className="text-xs tracking-ultra text-muted-foreground mb-2">QUANTITY</p>
                <div className="inline-flex items-center border border-border">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="p-3 hover:bg-muted"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-5 text-sm font-medium">{qty}</span>
                  <button
                    onClick={() => setQty(qty + 1)}
                    className="p-3 hover:bg-muted"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* CTAs */}
              <div className="mt-7 space-y-3">
                <Button
                  onClick={() => handleAddToCart(true)}
                  disabled={adding}
                  className="w-full bg-foreground text-background hover:bg-foreground/90 tracking-ultra h-12"
                >
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  {adding ? 'ADDING…' : 'ADD TO CART'}
                </Button>
                <Button
                  onClick={() => handleAddToCart(true)}
                  disabled={adding}
                  variant="outline"
                  className="w-full tracking-ultra h-12"
                >
                  <Zap className="mr-2 h-4 w-4" />
                  BUY IT NOW
                </Button>
              </div>

              {/* Shipping info */}
              <div className="mt-7 pt-6 border-t border-border space-y-3">
                {[
                  { icon: Truck, text: 'Shipped within 7-10 business days' },
                  { icon: RefreshCw, text: 'Easy returns within 14 days' },
                  { icon: Gift, text: 'Random orders get a free gift' },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-3 text-sm text-muted-foreground">
                    <item.icon className="h-4 w-4" />
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>

              {/* Fit recommendation */}
              <div className="mt-7 border border-border p-5">
                <p className="text-xs tracking-ultra font-semibold mb-3">FIT RECOMMENDATION</p>
                <div className="flex gap-1 mb-4">
                  {FIT_TABS.map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setActiveFit(f.key)}
                      className={`flex-1 px-3 py-2 text-xs tracking-ultra font-medium border transition-colors ${
                        activeFit === f.key
                          ? 'bg-foreground text-background border-foreground'
                          : 'border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {f.label.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <Check className="h-3 w-3" /> {fitData.male}
                  </p>
                  <p className="flex items-center gap-2">
                    <Check className="h-3 w-3" /> {fitData.female}
                  </p>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  This piece fits <span className="text-foreground font-medium">{fitLabel(product.fit)}</span>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="border-t border-border py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-10">
              <div>
                <p className="text-xs tracking-ultra text-muted-foreground mb-2">YOU MAY ALSO LIKE</p>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight">COMPLETE THE LOOK</h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => onNavigate('collection')}
                className="tracking-ultra hidden sm:inline-flex"
              >
                <ChevronLeft className="mr-2 h-4 w-4 rotate-180" />
                VIEW ALL
              </Button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {related.slice(0, 4).map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} onOpen={onOpenProduct} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

function colorHex(name: string): string {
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
