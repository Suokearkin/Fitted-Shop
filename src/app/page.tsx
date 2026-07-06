'use client'

import * as React from 'react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { CartDrawer } from '@/components/cart-drawer'
import { CartProvider } from '@/components/cart-provider'
import { SearchDialog } from '@/components/search-dialog'
import { AuthModal } from '@/components/auth-modal'
import { HomeView } from '@/components/views/home-view'
import { CollectionView } from '@/components/views/collection-view'
import { LookbookView } from '@/components/views/lookbook-view'
import { AboutView } from '@/components/views/about-view'
import { ContactView } from '@/components/views/contact-view'
import { ProductView } from '@/components/views/product-view'
import { CheckoutView } from '@/components/views/checkout-view'
import { ConfirmationView } from '@/components/views/confirmation-view'
import type { NavState, Product, ViewKey, CompletedOrder } from '@/lib/types'

export default function Home() {
  const [nav, setNav] = React.useState<NavState>({ view: 'home' })
  const [cartOpen, setCartOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [authOpen, setAuthOpen] = React.useState(false)
  const [authMode, setAuthMode] = React.useState<'login' | 'signup'>('login')
  const [products, setProducts] = React.useState<Product[]>([])
  const [activeProduct, setActiveProduct] = React.useState<Product | null>(null)
  const [loadingProduct, setLoadingProduct] = React.useState(false)
  const [completedOrder, setCompletedOrder] = React.useState<CompletedOrder | null>(null)

  // Fetch all products on mount
  React.useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((data: Product[]) => setProducts(data))
      .catch(() => {})
  }, [])

  // Scroll to top whenever view changes
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [nav.view, nav.productSlug])

  // Hash-based deep-linking for product views (used by checkout/order redirects)
  React.useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash
      if (hash.startsWith('#order-')) {
        // Show order confirmation toast handled elsewhere
        window.location.hash = ''
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const handleNavigate = React.useCallback((view: ViewKey, category?: string) => {
    setNav({ view, category })
  }, [])

  const handleOrderComplete = React.useCallback((order: CompletedOrder) => {
    setCompletedOrder(order)
    setNav({ view: 'confirmation' })
    window.dispatchEvent(new CustomEvent('fitted:order-complete'))
  }, [])

  const handleOpenProduct = React.useCallback(async (slug: string) => {
    setNav({ view: 'product', productSlug: slug })
    setLoadingProduct(true)
    try {
      const res = await fetch(`/api/products?slug=${slug}`)
      if (res.ok) {
        setActiveProduct(await res.json())
      }
    } finally {
      setLoadingProduct(false)
    }
  }, [])

  // When the nav.productSlug changes, fetch the product
  React.useEffect(() => {
    if (nav.view === 'product' && nav.productSlug) {
      setLoadingProduct(true)
      fetch(`/api/products?slug=${nav.productSlug}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((p) => setActiveProduct(p))
        .finally(() => setLoadingProduct(false))
    } else {
      setActiveProduct(null)
    }
  }, [nav.view, nav.productSlug])

  // Refresh cart after order completion
  React.useEffect(() => {
    const handler = () => {
      // cart-provider refreshes itself via its own state
    }
    window.addEventListener('fitted:order-complete', handler)
    return () => window.removeEventListener('fitted:order-complete', handler)
  }, [])

  const related = React.useMemo(() => {
    if (!activeProduct) return []
    return products.filter((p) => p.id !== activeProduct.id && p.category === activeProduct.category).slice(0, 4)
      .length > 0
      ? products.filter((p) => p.id !== activeProduct.id && p.category === activeProduct.category).slice(0, 4)
      : products.filter((p) => p.id !== activeProduct.id).slice(0, 4)
  }, [activeProduct, products])

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader
          nav={nav}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenAuth={(mode) => {
            setAuthMode(mode)
            setAuthOpen(true)
          }}
        />

        <main className="flex-1">
          {nav.view === 'home' && (
            <HomeView
              products={products}
              onNavigate={handleNavigate}
              onOpenProduct={handleOpenProduct}
            />
          )}
          {nav.view === 'collection' && (
            <CollectionView
              products={products}
              initialCategory={nav.category}
              onOpenProduct={handleOpenProduct}
              onNavigate={handleNavigate}
            />
          )}
          {nav.view === 'lookbook' && (
            <LookbookView onNavigate={handleNavigate} onOpenProduct={handleOpenProduct} />
          )}
          {nav.view === 'about' && <AboutView onNavigate={handleNavigate} />}
          {nav.view === 'contact' && <ContactView />}
          {nav.view === 'product' &&
            (loadingProduct || !activeProduct ? (
              <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                  <div className="h-8 w-8 mx-auto mb-3 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
                  <p className="text-xs tracking-ultra text-muted-foreground">LOADING…</p>
                </div>
              </div>
            ) : (
              <ProductView
                product={activeProduct}
                related={related}
                onOpenProduct={handleOpenProduct}
                onNavigate={handleNavigate}
                onOpenCart={() => setCartOpen(true)}
              />
            ))}
          {nav.view === 'checkout' && (
            <CheckoutView onNavigate={handleNavigate} onOrderComplete={handleOrderComplete} />
          )}
          {nav.view === 'confirmation' && (
            <ConfirmationView order={completedOrder} onNavigate={handleNavigate} />
          )}
        </main>

        <SiteFooter onNavigate={handleNavigate} />

        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          onNavigate={handleNavigate}
        />
        <SearchDialog
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onOpenProduct={handleOpenProduct}
          onNavigate={handleNavigate}
        />
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          initialMode={authMode}
        />
      </div>
    </CartProvider>
  )
}
