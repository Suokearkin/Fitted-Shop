'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Check, Package, Truck, ArrowRight, Mail, Copy, Calendar } from 'lucide-react'
import { toast } from 'sonner'
import { formatPrimary, formatSecondary, Currency } from '@/lib/currency'
import type { ViewKey, CompletedOrder } from '@/lib/types'

interface ConfirmationViewProps {
  order: CompletedOrder | null
  onNavigate: (view: ViewKey) => void
}

export function ConfirmationView({ order, onNavigate }: ConfirmationViewProps) {
  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-black tracking-tight">Order Not Found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn&apos;t find this order — it may have expired or the link is no longer valid.
        </p>
        <button
          onClick={() => onNavigate('collection')}
          className="mt-6 inline-flex h-12 items-center justify-center bg-foreground px-8 text-sm font-semibold uppercase tracking-[0.1em] text-background hover:bg-foreground/90"
        >
          Continue Shopping
        </button>
      </div>
    )
  }

  const orderNumber = order.orderId.slice(-8).toUpperCase()
  const currency = (order.currency as Currency) || 'USD'
  const paymentMethodLabels: Record<string, string> = {
    cod: 'Cash on Delivery',
    abapay_khqr: 'ABA KHQR',
    abapay_khqr_deeplink: 'ABA KHQR',
  }
  const isCod = order.paymentMethod === 'cod'
  const paidLabel = paymentMethodLabels[order.paymentMethod] || 'ABA KHQR'

  function copyOrderNumber() {
    navigator.clipboard?.writeText(orderNumber)
    toast.success('Order number copied')
  }

  return (
    <div className="animate-fade-in mx-auto max-w-2xl px-4 sm:px-6 py-12 sm:py-16">
      {/* Success illustration */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex justify-center"
      >
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-foreground text-background">
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.25, type: 'spring', stiffness: 200, damping: 12 }}
          >
            <Check className="h-9 w-9" strokeWidth={3} />
          </motion.span>
        </div>
      </motion.div>

      <div className="mt-6 text-center">
        <p className="text-xs tracking-[0.15em] uppercase text-muted-foreground">Order Confirmed</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">Thank you, {order.fullName.split(' ')[0]}.</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          A confirmation has been sent to{' '}
          <span className="text-foreground font-medium">{order.email}</span>.
        </p>
      </div>

      {/* Order info card */}
      <div className="mt-8 rounded-2xl border border-border overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-border">
          <div className="p-5">
            <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">Order Number</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="text-lg font-black tracking-tight font-mono">#{orderNumber}</span>
              <button
                onClick={copyOrderNumber}
                className="p-1 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Copy order number"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="p-5">
            <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">Payment Status</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${isCod ? 'bg-amber-500' : 'bg-foreground'}`} />
              <span className="text-lg font-bold tracking-tight">{isCod ? 'Pending' : 'Paid'}</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {isCod ? 'Pay with cash on delivery' : `via ${paidLabel}`}
            </p>
          </div>
        </div>

        <div className="border-t border-border p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Truck className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">
                Estimated Delivery
              </p>
              <p className="text-sm font-semibold">{order.estimatedDelivery}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">
                Order Date
              </p>
              <p className="text-sm font-semibold">
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                  : new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="border-t border-border p-5 space-y-3">
          {order.items.map((item, i) => (
            <div key={i} className="flex items-center justify-between text-sm">
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  Size {item.size} · Qty {item.qty}
                </p>
              </div>
              <span className="font-medium whitespace-nowrap">
                {formatPrimary(item.price * item.qty, currency)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-border p-5 flex items-baseline justify-between">
          <span className="text-sm font-bold tracking-[0.05em] uppercase">Total Paid</span>
          <div className="text-right">
            <p className="text-xl font-black tracking-tight">{formatPrimary(order.total, currency)}</p>
            <p className="text-[11px] text-muted-foreground">≈ {formatSecondary(order.total, currency)}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-7 flex flex-col sm:flex-row gap-3">
        <button
          onClick={() => toast.success('Tracking link will be emailed when your order ships.')}
          className="flex flex-1 h-12 items-center justify-center gap-2 bg-foreground text-background text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors"
        >
          <Package className="h-4 w-4" />
          Track Order
        </button>
        <button
          onClick={() => onNavigate('collection')}
          className="flex flex-1 h-12 items-center justify-center gap-2 border border-foreground text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground hover:text-background transition-colors"
        >
          Continue Shopping
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Mail className="h-3.5 w-3.5" />
        Questions? Reply to your confirmation email or contact hello@fitted.brand
      </div>
    </div>
  )
}
