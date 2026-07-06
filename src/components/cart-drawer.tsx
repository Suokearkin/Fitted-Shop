'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { useCart } from '@/components/cart-provider'
import { formatPrice } from '@/lib/format'
import type { ViewKey } from '@/lib/types'

interface CartDrawerProps {
  open: boolean
  onClose: () => void
  onNavigate: (view: ViewKey) => void
}

export function CartDrawer({ open, onClose, onNavigate }: CartDrawerProps) {
  const { items, update, remove, loading } = useCart()
  const { data: session } = useSession()
  const [checkoutOpen, setCheckoutOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [form, setForm] = React.useState({
    email: '',
    fullName: '',
    address: '',
    city: '',
    zip: '',
    country: '',
  })

  // Prefill email + name when the user is signed in
  React.useEffect(() => {
    if (session?.user) {
      setForm((f) => ({
        ...f,
        email: f.email || (session.user.email || ''),
        fullName: f.fullName || (session.user.name || ''),
      }))
    }
  }, [session])

  const subtotal = items.reduce((sum, i) => sum + i.qty * i.product.price, 0)
  const shipping = subtotal >= 99 || subtotal === 0 ? 0 : 8
  const total = subtotal + shipping

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...form,
          total,
          items: items.map((i) => ({
            name: i.product.name,
            size: i.size,
            color: i.color,
            qty: i.qty,
            price: i.product.price,
          })),
        }),
      })
      if (res.ok) {
        const data = await res.json()
        window.location.hash = `#order-${data.orderId}`
        setCheckoutOpen(false)
        onClose()
        onNavigate('home')
        // Soft refresh cart
        window.dispatchEvent(new CustomEvent('fitted:order-complete'))
      }
    } catch {
      /* ignore */
    } finally {
      setSubmitting(false)
    }
  }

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
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-0 top-0 z-[60] h-full w-full max-w-md bg-background flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" />
                <h3 className="text-sm tracking-ultra font-semibold">
                  YOUR CART ({items.length})
                </h3>
              </div>
              <button onClick={onClose} aria-label="Close cart" className="p-1.5 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            {checkoutOpen ? (
              /* Checkout form */
              <form onSubmit={handleCheckout} className="flex-1 overflow-y-auto px-5 py-4 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="text-xs tracking-ultra text-muted-foreground hover:text-foreground mb-4"
                >
                  ← BACK TO CART
                </button>
                <h4 className="text-base font-bold tracking-tight mb-4">CHECKOUT</h4>
                <div className="space-y-3">
                  <input
                    required
                    type="email"
                    placeholder="Email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                  <input
                    required
                    placeholder="Full name"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                  <input
                    required
                    placeholder="Address"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <input
                      required
                      placeholder="ZIP"
                      value={form.zip}
                      onChange={(e) => setForm({ ...form, zip: e.target.value })}
                      className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                  <input
                    required
                    placeholder="Country"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>

                <div className="mt-5 pt-4 border-t border-border space-y-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                  </div>
                  <div className="flex justify-between font-bold pt-2 border-t border-border">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-5 bg-foreground text-background hover:bg-foreground/90 tracking-ultra"
                >
                  {submitting ? 'PLACING ORDER…' : `PAY ${formatPrice(total)}`}
                </Button>
                {session?.user ? (
                  <p className="text-[11px] text-muted-foreground mt-3 text-center">
                    Signed in as {session.user.email} — order saved to your account.
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground mt-3 text-center">
                    Demo checkout — no real payment processed.
                  </p>
                )}
              </form>
            ) : items.length === 0 ? (
              /* Empty state */
              <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
                <ShoppingBag className="h-10 w-10 text-muted-foreground" />
                <div>
                  <p className="font-semibold tracking-tight">Your cart is empty</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Add some pieces from the FW26 collection.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    onClose()
                    onNavigate('collection')
                  }}
                  className="bg-foreground text-background hover:bg-foreground/90 tracking-ultra"
                >
                  EXPLORE COLLECTION
                </Button>
              </div>
            ) : (
              <>
                {/* Items list */}
                <div className="flex-1 overflow-y-auto px-5 py-4 scrollbar-thin">
                  <div className="space-y-4">
                    {items.map((item) => (
                      <div key={item.id} className="flex gap-3">
                        <div className="h-24 w-20 shrink-0 overflow-hidden bg-muted">
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{item.product.name}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Size: {item.size}
                                {item.color && <span> · Color: {item.color}</span>}
                              </p>
                            </div>
                            <button
                              onClick={() => remove(item.id)}
                              disabled={loading}
                              className="text-muted-foreground hover:text-foreground p-1"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center border border-border">
                              <button
                                onClick={() => update(item.id, item.qty - 1)}
                                disabled={loading}
                                className="p-1.5 hover:bg-muted"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-3 text-xs font-medium">{item.qty}</span>
                              <button
                                onClick={() => update(item.id, item.qty + 1)}
                                disabled={loading}
                                className="p-1.5 hover:bg-muted"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="text-sm font-semibold">
                              {formatPrice(item.product.price * item.qty)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer */}
                <div className="border-t border-border px-5 py-4 space-y-3">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Shipping</span>
                      <span>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                    </div>
                    <div className="flex justify-between font-bold pt-2 border-t border-border">
                      <span>Total</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>
                  {subtotal < 99 && (
                    <p className="text-[11px] text-muted-foreground text-center">
                      Add {formatPrice(99 - subtotal)} more for free shipping.
                    </p>
                  )}
                  <Button
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full bg-foreground text-background hover:bg-foreground/90 tracking-ultra"
                  >
                    CHECKOUT
                  </Button>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
