'use client'

import * as React from 'react'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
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
  Heart,
  Share2,
  Ruler,
  Scissors,
  Shirt,
  Info,
  Bell,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/product-card'
import { ReviewsSection } from '@/components/reviews-section'
import { useCart } from '@/components/cart-provider'
import { useWishlist } from '@/components/wishlist-provider'
import { useRecentlyViewed } from '@/hooks/use-recently-viewed'
import type { Product, ViewKey } from '@/lib/types'
import { formatPrice, fitLabel } from '@/lib/format'
import { StockIndicator } from '@/components/ui-primitives'
import { productImageSrc, handleProductImageError } from '@/lib/image'

interface ProductViewProps {
  product: Product
  related: Product[]
  recentlyViewed: Product[]
  onOpenProduct: (slug: string) => void
  onNavigate: (view: ViewKey) => void
  onOpenCart: () => void
}

// Rarely opened — code-split out of the product page's initial bundle.
const SizeGuideModal = dynamic(() => import('@/components/size-guide-modal').then((m) => m.SizeGuideModal), { ssr: false })

const FIT_TABS: { key: Product['fit']; label: string; male: string; female: string }[] = [
  { key: 'SMALL', label: 'Small', male: 'Male: 188cm 6\'1" | Size: L', female: 'Female: 165cm 5\'5" | Size: XS' },
  { key: 'TRUE_TO_SIZE', label: 'True To Size', male: 'Male: 188cm 6\'1" | Size: M', female: 'Female: 165cm 5\'5" | Size: S' },
  { key: 'BAGGY', label: 'Baggy', male: 'Male: 188cm 6\'1" | Size: S', female: 'Female: 165cm 5\'5" | Size: XS' },
]

const TABS = ['Details', 'Material & Care', 'Shipping & Returns', 'Size & Fit'] as const
type Tab = (typeof TABS)[number]

export function ProductView({
  product,
  related,
  recentlyViewed,
  onOpenProduct,
  onNavigate,
  onOpenCart,
}: ProductViewProps) {
  const [activeImg, setActiveImg] = React.useState(0)
  const [imgLoaded, setImgLoaded] = React.useState(false)
  const [size, setSize] = React.useState<string>('')
  const [qty, setQty] = React.useState(1)
  const [activeFit, setActiveFit] = React.useState<Product['fit']>(product.fit)
  const [adding, setAdding] = React.useState(false)
  const [zoom, setZoom] = React.useState(false)
  const [zoomPos, setZoomPos] = React.useState({ x: 50, y: 50 })
  const [sizeGuideOpen, setSizeGuideOpen] = React.useState(false)
  const [tab, setTab] = React.useState<Tab>('Details')
  const { add } = useCart()
  const { toggle: toggleWishlist, has: hasWishlist, loading: wishlistLoading } = useWishlist()
  const { addView } = useRecentlyViewed()
  const { status } = useSession()
  const statusRef = React.useRef(status)
  statusRef.current = status
  const imgRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    setActiveImg(0)
    setImgLoaded(false)
    setSize('')
    setQty(1)
    setActiveFit(product.fit)
    setTab('Details')
    addView(product.id)
  }, [product.id, product.fit, addView])

  function selectImage(i: number) {
    setImgLoaded(false)
    setActiveImg(i)
  }

  async function handleAddToCart(buyNow = false) {
    if (!product.inStock || product.stockQty <= 0) return
    if (!size) {
      toast.error('Please select a size')
      return
    }
    setAdding(true)
    try {
      const { merged } = await add(product.id, size, qty)
      if (buyNow) {
        // Buy It Now — auth-gated, then checkout
        if (statusRef.current !== 'authenticated') {
          try {
            localStorage.setItem(
              'fitted_pending_action',
              JSON.stringify({
                type: 'checkout',
                message: 'Please sign in or create an account before placing your order.',
              })
            )
          } catch { /* ignore */ }
          window.dispatchEvent(
            new CustomEvent('fitted:open-auth', {
              detail: { mode: 'login', message: 'Please sign in or create an account before placing your order.' },
            })
          )
          return
        }
        onNavigate('checkout')
      } else {
        toast.success(merged ? 'Cart Updated' : `${product.name} added to cart`)
      }
    } catch {
      toast.error('Could not add this item to your cart. Please try again.')
    } finally {
      setAdding(false)
    }
  }

  async function handleWishlist() {
    const result = await toggleWishlist(product.id)
    if (result === 'added') toast.success('Saved to Wishlist')
    else if (result === 'removed') toast.success('Removed from Wishlist')
    else if (result === 'error') toast.error('Could not update your wishlist. Please try again.')
  }

  function handleShare() {
    const url = window.location.href
    if (navigator.share) {
      navigator.share({ title: product.name, url }).catch(() => {})
    } else {
      navigator.clipboard?.writeText(url)
      toast.success('Link copied')
    }
  }

  function handleZoomMove(e: React.MouseEvent) {
    if (!imgRef.current) return
    const rect = imgRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setZoomPos({ x, y })
  }

  const fitData = FIT_TABS.find((f) => f.key === activeFit) || FIT_TABS[1]
  const onSale = product.compareAtPrice && product.compareAtPrice > product.price
  const wishlisted = hasWishlist(product.id)
  const outOfStock = !product.inStock || product.stockQty <= 0
  const subtotal = product.price * qty

  return (
    <div className="animate-fade-in">
      {/* Breadcrumb */}
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-muted-foreground">
          <button onClick={() => onNavigate('home')} className="hover:text-foreground">HOME</button>
          <span>/</span>
          <button onClick={() => onNavigate('collection')} className="hover:text-foreground">COLLECTION</button>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </div>
      </div>

      {/* Main */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 min-w-0">
            {/* Gallery */}
            <div className="min-w-0">
              <motion.div
                key={activeImg}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                ref={imgRef}
                onMouseEnter={() => setZoom(true)}
                onMouseLeave={() => setZoom(false)}
                onMouseMove={handleZoomMove}
                className="relative aspect-square overflow-hidden bg-muted cursor-zoom-in"
              >
                <Image
                  src={productImageSrc(product.images, activeImg)}
                  alt={product.name}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  priority={activeImg === 0}
                  onError={handleProductImageError}
                  onLoad={() => setImgLoaded(true)}
                  className={`object-cover transition-[opacity,transform] duration-200 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                  style={zoom ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`, transform: 'scale(1.8)' } : undefined}
                />
                {product.badge && (
                  <span className="absolute top-4 left-4 px-2.5 py-1 text-[10px] tracking-[0.1em] font-bold bg-foreground text-background">
                    {product.badge}
                  </span>
                )}
                {onSale && (
                  <span className="absolute top-4 left-4 mt-7 px-2.5 py-1 text-[10px] tracking-[0.1em] font-bold bg-brand-accent text-black">
                    SALE
                  </span>
                )}
              </motion.div>
              {product.images.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => selectImage(i)}
                      aria-label={`View image ${i + 1} of ${product.images.length}`}
                      aria-pressed={activeImg === i}
                      className={`relative aspect-square overflow-hidden bg-muted border-2 transition-colors ${
                        activeImg === i ? 'border-foreground' : 'border-transparent hover:border-foreground/40'
                      }`}
                    >
                      <Image
                        src={img}
                        alt={`${product.name} ${i + 1}`}
                        fill
                        sizes="25vw"
                        onError={handleProductImageError}
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground text-center">Hover to zoom</p>
            </div>

            {/* Info */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground">{product.category}</p>
                {product.collection && (
                  <span className="text-[10px] tracking-[0.1em] uppercase px-2 py-0.5 border border-border">
                    {product.collection}
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{product.name}</h1>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < Math.round(product.rating) ? 'fill-foreground text-foreground' : 'text-muted-foreground'
                      }`}
                    />
                  ))}
                </div>
                <button
                  onClick={() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })}
                  className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                >
                  {product.rating.toFixed(1)} · {product.reviews} reviews
                </button>
              </div>

              <div className="mt-5 flex items-baseline gap-3">
                <p className="text-3xl font-black tracking-tight">{formatPrice(product.price)}</p>
                {onSale && (
                  <p className="text-lg text-muted-foreground line-through">{formatPrice(product.compareAtPrice!)}</p>
                )}
              </div>

              <p className="mt-5 text-sm text-muted-foreground leading-relaxed">{product.description}</p>

              {/* Size selector */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground">
                    Size{size && <span className="text-foreground normal-case tracking-normal ml-1">— {size}</span>}
                  </p>
                  <button
                    onClick={() => setSizeGuideOpen(true)}
                    className="flex items-center gap-1.5 text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground underline underline-offset-4"
                  >
                    <Ruler className="h-3.5 w-3.5" /> Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => {
                    // Stock is tracked per-product, not per-size, so "unavailable" only
                    // reflects the product being fully out of stock.
                    const unavailable = outOfStock
                    const active = size === s
                    return (
                      <button
                        key={s}
                        onClick={() => !unavailable && setSize(s)}
                        disabled={unavailable}
                        aria-disabled={unavailable}
                        className={`min-w-[3rem] h-12 px-3 text-sm font-medium tracking-[0.1em] border transition-all ${
                          active
                            ? 'bg-foreground text-background border-foreground'
                            : unavailable
                              ? 'border-border text-muted-foreground/40 line-through cursor-not-allowed bg-muted/30'
                              : 'border-border hover:border-foreground'
                        }`}
                      >
                        {s}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Qty */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground">Quantity</p>
                  <StockIndicator qty={product.stockQty} />
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="inline-flex items-center border border-border">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      disabled={qty <= 1 || outOfStock}
                      className="p-3 hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="px-5 text-sm font-medium min-w-12 text-center">{qty}</span>
                    <button
                      onClick={() => setQty(Math.min(product.stockQty, qty + 1))}
                      disabled={outOfStock || qty >= product.stockQty}
                      className="p-3 hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Subtotal <span className="text-foreground font-semibold ml-1">{formatPrice(subtotal)}</span>
                  </p>
                </div>
              </div>

              {/* CTAs */}
              {outOfStock ? (
                <div className="mt-7 space-y-3">
                  <div className="flex h-12 items-center justify-center bg-muted text-muted-foreground text-sm font-semibold uppercase tracking-[0.1em]">
                    Out of Stock
                  </div>
                  <button
                    onClick={() => toast.success('We\'ll notify you when this is back in stock.')}
                    className="w-full flex h-11 items-center justify-center gap-2 border border-foreground text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground hover:text-background transition-colors"
                  >
                    <Bell className="h-4 w-4" /> Notify Me
                  </button>
                </div>
              ) : (
                <div className="mt-7 grid grid-cols-2 gap-3 max-[480px]:grid-cols-1">
                  <Button
                    onClick={() => handleAddToCart(false)}
                    disabled={adding}
                    className="bg-foreground text-background hover:bg-foreground/90 tracking-[0.1em] h-12 w-full"
                  >
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    {adding ? 'Adding…' : 'Add to Cart'}
                  </Button>
                  <Button
                    onClick={() => handleAddToCart(true)}
                    disabled={adding}
                    variant="outline"
                    className="tracking-[0.1em] h-12 w-full"
                  >
                    <Zap className="mr-2 h-4 w-4" />
                    Buy It Now
                  </Button>
                </div>
              )}

              {/* Wishlist + Share */}
              <div className="mt-3 flex gap-3 max-[480px]:grid max-[480px]:grid-cols-[1fr_auto]">
                <button
                  onClick={handleWishlist}
                  disabled={wishlistLoading}
                  className={`flex-1 flex h-11 items-center justify-center gap-2 border text-sm font-semibold uppercase tracking-[0.1em] transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                    wishlisted
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border hover:border-foreground'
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
                  {wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                </button>
                <button
                  onClick={handleShare}
                  className="flex h-11 w-11 items-center justify-center border border-border hover:border-foreground transition-colors shrink-0"
                  aria-label="Share product"
                >
                  <Share2 className="h-4 w-4" />
                </button>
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

              {/* Tabs: Details / Material & Care / Shipping & Returns / Size & Fit */}
              <div className="mt-8 border-t border-border pt-6">
                <div className="flex gap-1 overflow-x-auto scrollbar-hidden -mx-1 px-1">
                  {TABS.map((t) => (
                    <button
                      key={t}
                      onClick={() => setTab(t)}
                      className={`whitespace-nowrap px-3 py-2 text-xs tracking-[0.1em] uppercase font-medium border-b-2 transition-colors ${
                        tab === t ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="mt-4 text-sm text-muted-foreground leading-relaxed space-y-2">
                  {tab === 'Details' && (
                    <>
                      <p>{product.description}</p>
                      {product.modelInfo && (
                        <p className="flex items-center gap-2 pt-2"><Info className="h-4 w-4" /> {product.modelInfo}</p>
                      )}
                    </>
                  )}
                  {tab === 'Material & Care' && (
                    <>
                      {product.material && (
                        <p className="flex items-center gap-2"><Shirt className="h-4 w-4" /> <strong className="text-foreground">Material:</strong> {product.material}</p>
                      )}
                      {product.care && (
                        <p className="flex items-center gap-2"><Scissors className="h-4 w-4" /> <strong className="text-foreground">Care:</strong> {product.care}</p>
                      )}
                    </>
                  )}
                  {tab === 'Shipping & Returns' && (
                    <>
                      <p>Standard delivery 3–5 business days. Express 1–2 business days. Free shipping on orders over $99.</p>
                      <p>Returns accepted within 14 days. Items must be unworn with tags attached. Sale items are final sale.</p>
                    </>
                  )}
                  {tab === 'Size & Fit' && (
                    <>
                      <p>This piece fits <strong className="text-foreground">{fitLabel(product.fit)}</strong>.</p>
                      <div className="flex gap-1 my-3">
                        {FIT_TABS.map((f) => (
                          <button
                            key={f.key}
                            onClick={() => setActiveFit(f.key)}
                            className={`flex-1 px-3 py-2 text-xs tracking-[0.1em] font-medium border transition-colors ${
                              activeFit === f.key ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {f.label.toUpperCase()}
                          </button>
                        ))}
                      </div>
                      <p className="flex items-center gap-2 text-xs"><Check className="h-3 w-3" /> {fitData.male}</p>
                      <p className="flex items-center gap-2 text-xs"><Check className="h-3 w-3" /> {fitData.female}</p>
                      <button
                        onClick={() => setSizeGuideOpen(true)}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs tracking-[0.1em] uppercase font-semibold underline underline-offset-4"
                      >
                        <Ruler className="h-3.5 w-3.5" /> Open Size Guide
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <div id="reviews">
        <ReviewsSection productId={product.id} productSlug={product.slug} rating={product.rating} reviewCount={product.reviews} />
      </div>

      {/* Recently viewed */}
      {recentlyViewed.length > 0 && (
        <section className="border-t border-border py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-8">Recently Viewed</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewed.filter((p) => p.id !== product.id).slice(0, 4).map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} onOpen={onOpenProduct} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="border-t border-border py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-10">
              <div>
                <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2">YOU MAY ALSO LIKE</p>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight">COMPLETE THE LOOK</h2>
              </div>
              <Button
                variant="ghost"
                onClick={() => onNavigate('collection')}
                className="tracking-[0.1em] hidden sm:inline-flex"
              >
                <ChevronLeft className="mr-2 h-4 w-4 rotate-180" /> VIEW ALL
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

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} fit={product.fit} />
    </div>
  )
}
