'use client'

import * as React from 'react'
import dynamic from 'next/dynamic'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { CartDrawer } from '@/components/cart-drawer'
import { CartProvider } from '@/components/cart-provider'
import { WishlistProvider } from '@/components/wishlist-provider'
import { HomeView } from '@/components/views/home-view'
import { CollectionView } from '@/components/views/collection-view'
import { LookbookView } from '@/components/views/lookbook-view'
import { AboutView } from '@/components/views/about-view'
import { ContactView } from '@/components/views/contact-view'
import { ProductView } from '@/components/views/product-view'
import { CheckoutView } from '@/components/views/checkout-view'
import { ConfirmationView } from '@/components/views/confirmation-view'
import { PaymentProcessingView } from '@/components/views/payment-processing-view'
import { PaymentFailedView } from '@/components/views/payment-failed-view'
import { PaymentCancelledView } from '@/components/views/payment-cancelled-view'
import { WishlistView } from '@/components/views/wishlist-view'
import { CompareView } from '@/components/views/compare-view'
import { AccountView } from '@/components/views/account-view'
import { OrdersView } from '@/components/views/orders-view'
import { HelpView } from '@/components/views/help-view'
import type { NavState, Product, ViewKey, CompletedOrder } from '@/lib/types'

// Occasional-use overlays are mounted on every page regardless of which view is
// active — code-split them out of the initial bundle since most visits never open them.
const SearchOverlay = dynamic(() => import('@/components/search-overlay').then((m) => m.SearchOverlay), { ssr: false })
const NotificationsDrawer = dynamic(() => import('@/components/notifications-drawer').then((m) => m.NotificationsDrawer), { ssr: false })
const AuthModal = dynamic(() => import('@/components/auth-modal').then((m) => m.AuthModal), { ssr: false })

export default function Home() {
  const [nav, setNav] = React.useState<NavState>({ view: 'home' })
  const [cartOpen, setCartOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [notificationsOpen, setNotificationsOpen] = React.useState(false)
  const [authOpen, setAuthOpen] = React.useState(false)
  const [authMode, setAuthMode] = React.useState<'login' | 'signup'>('login')
  const [authMessage, setAuthMessage] = React.useState<string | undefined>(undefined)
  const [products, setProducts] = React.useState<Product[]>([])
  const [activeProduct, setActiveProduct] = React.useState<Product | null>(null)
  const [loadingProduct, setLoadingProduct] = React.useState(false)
  const [productNotFound, setProductNotFound] = React.useState(false)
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

  // Open auth modal via custom event (from account/orders/wishlist/checkout gates)
  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { mode?: 'login' | 'signup'; message?: string } | undefined
      setAuthMode(detail?.mode || 'login')
      setAuthMessage(detail?.message)
      setAuthOpen(true)
    }
    window.addEventListener('fitted:open-auth', handler as EventListener)
    return () => window.removeEventListener('fitted:open-auth', handler as EventListener)
  }, [])

  // Resume a pending checkout action after successful login
  React.useEffect(() => {
    const handler = () => {
      try {
        const raw = localStorage.getItem('fitted_pending_action')
        if (!raw) return
        const pending = JSON.parse(raw) as { type: string }
        if (pending.type === 'checkout') {
          localStorage.removeItem('fitted_pending_action')
          setNav({ view: 'checkout' })
        }
        // wishlist resume is handled by the wishlist provider
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('fitted:auth-success', handler as EventListener)
    return () => window.removeEventListener('fitted:auth-success', handler as EventListener)
  }, [])

  const handleNavigate = React.useCallback((view: ViewKey, category?: string) => {
    setNav({ view, category })
  }, [])

  const handleOrderComplete = React.useCallback((order: CompletedOrder) => {
    setCompletedOrder(order)
    setNav({ view: 'confirmation' })
    window.dispatchEvent(new CustomEvent('fitted:order-complete'))
  }, [])

  // PayWay redirects the browser back here via continue_success_url/cancel_url
  // (the webhook, which actually confirms payment, is a separate server-to-server
  // call — never trust these query params alone, always re-fetch the real status).
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const result = params.get('paymentResult')
    const orderId = params.get('orderId')
    if (!result || !orderId) return
    window.history.replaceState({}, '', window.location.pathname)

    if (result === 'cancelled') {
      setNav({ view: 'payment-cancelled' })
      return
    }

    let cancelled = false
    setNav({ view: 'payment-processing' })
    ;(async () => {
      for (let attempt = 0; attempt < 20 && !cancelled; attempt++) {
        try {
          const res = await fetch(`/api/orders/${orderId}`)
          if (res.ok) {
            const data = await res.json()
            if (data.paymentStatus === 'PAID') {
              setCompletedOrder({
                id: data.id,
                orderId: data.id,
                email: data.email,
                fullName: data.fullName,
                total: data.total,
                currency: data.currency,
                paymentMethod: data.paymentMethod || 'abapay_khqr_deeplink',
                deliveryMethod: data.deliveryMethod || 'standard',
                estimatedDelivery: data.estimatedDelivery || '',
                createdAt: data.createdAt,
                items: data.items,
              })
              setNav({ view: 'confirmation' })
              window.dispatchEvent(new CustomEvent('fitted:order-complete'))
              return
            }
            if (data.paymentStatus === 'FAILED' || data.paymentStatus === 'CANCELLED') {
              setNav({ view: 'payment-failed' })
              return
            }
          }
        } catch {
          /* keep polling */
        }
        await new Promise((r) => setTimeout(r, 2000))
      }
      if (!cancelled) setNav({ view: 'payment-failed' })
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const handleOpenProduct = React.useCallback(async (slug: string) => {
    setNav({ view: 'product', productSlug: slug })
    setLoadingProduct(true)
    setProductNotFound(false)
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
      setProductNotFound(false)
      fetch(`/api/products?slug=${nav.productSlug}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((p) => {
          setActiveProduct(p)
          if (!p) setProductNotFound(true)
        })
        .catch(() => setProductNotFound(true))
        .finally(() => setLoadingProduct(false))
    } else {
      setActiveProduct(null)
    }
  }, [nav.view, nav.productSlug])

  // Recently viewed products (fetched from API on mount)
  const [recentlyViewed, setRecentlyViewed] = React.useState<Product[]>([])
  React.useEffect(() => {
    fetch('/api/recently-viewed', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setRecentlyViewed(d.items || []))
      .catch(() => {})
  }, [nav.view === 'product' ? nav.productSlug : ''])

  const related = React.useMemo(() => {
    if (!activeProduct) return []
    const same = products.filter((p) => p.id !== activeProduct.id && p.category === activeProduct.category).slice(0, 4)
    return same.length > 0 ? same : products.filter((p) => p.id !== activeProduct.id).slice(0, 4)
  }, [activeProduct, products])

  return (
    <WishlistProvider>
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
            onOpenNotifications={() => setNotificationsOpen(true)}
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
                initialCollection={nav.collection}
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
              (loadingProduct ? (
                <div className="flex items-center justify-center min-h-[60vh]">
                  <div className="text-center">
                    <div className="h-8 w-8 mx-auto mb-3 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
                    <p className="text-xs tracking-[0.1em] uppercase text-muted-foreground">Loading…</p>
                  </div>
                </div>
              ) : productNotFound || !activeProduct ? (
                <div className="mx-auto max-w-xl px-4 py-24 text-center">
                  <h1 className="text-2xl font-black tracking-tight">Product Not Found</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    This product may have sold out or is no longer available.
                  </p>
                  <button
                    onClick={() => handleNavigate('collection')}
                    className="mt-6 inline-flex h-12 items-center justify-center bg-foreground px-8 text-sm font-semibold uppercase tracking-[0.1em] text-background hover:bg-foreground/90"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <ProductView
                  product={activeProduct}
                  related={related}
                  recentlyViewed={recentlyViewed}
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
            {nav.view === 'payment-processing' && <PaymentProcessingView />}
            {nav.view === 'payment-failed' && <PaymentFailedView onNavigate={handleNavigate} />}
            {nav.view === 'payment-cancelled' && <PaymentCancelledView onNavigate={handleNavigate} />}
            {nav.view === 'wishlist' && (
              <WishlistView products={products} onOpenProduct={handleOpenProduct} onNavigate={handleNavigate} />
            )}
            {nav.view === 'compare' && (
              <CompareView products={products} onOpenProduct={handleOpenProduct} onNavigate={handleNavigate} />
            )}
            {nav.view === 'account' && <AccountView onNavigate={handleNavigate} />}
            {nav.view === 'orders' && <OrdersView onNavigate={handleNavigate} />}
            {nav.view === 'help' && <HelpView onNavigate={handleNavigate} />}
          </main>

          <SiteFooter onNavigate={handleNavigate} />

          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            onNavigate={handleNavigate}
          />
          <SearchOverlay
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onOpenProduct={handleOpenProduct}
            onNavigate={handleNavigate}
            products={products}
          />
          <NotificationsDrawer
            open={notificationsOpen}
            onClose={() => setNotificationsOpen(false)}
          />
          <AuthModal
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            initialMode={authMode}
            message={authMessage}
          />
        </div>
      </CartProvider>
    </WishlistProvider>
  )
}
