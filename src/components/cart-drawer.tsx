'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Lock } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'
import { useCart } from '@/components/cart-provider'
import { formatPrice } from '@/lib/format'
import { useEscapeKey } from '@/hooks/use-escape-key'
import { productImageSrc, handleProductImageError } from '@/lib/image'
import type { ViewKey } from '@/lib/types'

interface CartDrawerProps {
  open: boolean
  onClose: () => void
  onNavigate: (view: ViewKey) => void
}

export function CartDrawer({ open, onClose, onNavigate }: CartDrawerProps) {
  const { items, update, remove, loading } = useCart()
  const { status } = useSession()

  useEscapeKey(open, onClose)

  async function handleUpdate(id: string, qty: number) {
    try {
      await update(id, qty)
    } catch {
      toast.error('Could not update quantity. Please try again.')
    }
  }

  async function handleRemove(id: string) {
    try {
      await remove(id)
    } catch {
      toast.error('Could not remove item. Please try again.')
    }
  }

  const subtotal = items.reduce((sum, i) => sum + i.qty * i.product.price, 0)
  const freeShippingThreshold = 99
  const shipping = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 8
  const total = subtotal + shipping

  function goToCheckout() {
    if (items.length === 0) return
    if (status !== 'authenticated') {
      try {
        localStorage.setItem(
          'fitted_pending_action',
          JSON.stringify({
            type: 'checkout',
            message: 'Please sign in or create an account before placing your order.',
          })
        )
      } catch {
        /* ignore */
      }
      onClose()
      window.dispatchEvent(
        new CustomEvent('fitted:open-auth', {
          detail: { mode: 'login', message: 'Please sign in or create an account before placing your order.' },
        })
      )
      return
    }
    onClose()
    onNavigate('checkout')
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
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="fixed right-0 top-0 z-[60] h-full w-full max-w-md bg-background flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" />
                <h3 id="cart-drawer-title" className="text-sm tracking-ultra font-semibold">
                  YOUR CART ({items.length})
                </h3>
              </div>
              <button onClick={onClose} aria-label="Close cart" className="p-1.5 hover:bg-muted rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length === 0 ? (
              /* Empty state */
              <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
                <ShoppingBag className="h-10 w-10 text-muted-foreground" />
                <div>
                  <p className="font-semibold tracking-tight">Your cart is empty</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Add some pieces from the FW26 collection.
                  </p>
                </div>
                <button
                  onClick={() => {
                    onClose()
                    onNavigate('collection')
                  }}
                  className="inline-flex h-11 items-center justify-center bg-foreground text-background px-6 text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90"
                >
                  EXPLORE COLLECTION
                </button>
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
                            src={productImageSrc(item.product.images, 0)}
                            alt={item.product.name}
                            onError={handleProductImageError}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">{item.product.name}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Size: {item.size}
                              </p>
                            </div>
                            <button
                              onClick={() => handleRemove(item.id)}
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
                                onClick={() => handleUpdate(item.id, item.qty - 1)}
                                disabled={loading}
                                className="p-1.5 hover:bg-muted"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-3 text-xs font-medium">{item.qty}</span>
                              <button
                                onClick={() => handleUpdate(item.id, item.qty + 1)}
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
                  {subtotal < freeShippingThreshold && (
                    <p className="text-[11px] text-muted-foreground text-center">
                      Add {formatPrice(freeShippingThreshold - subtotal)} more for free shipping.
                    </p>
                  )}
                  <button
                    onClick={goToCheckout}
                    disabled={loading}
                    className="flex w-full h-12 items-center justify-center gap-2 bg-foreground text-background text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    CHECKOUT
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    Secure SSL encrypted checkout
                  </p>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
