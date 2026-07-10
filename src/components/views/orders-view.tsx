'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Package, Truck, Clock, CreditCard, ChevronRight, ArrowLeft, Ban } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { EmptyState, Skeleton } from '@/components/ui-primitives'
import { Badge } from '@/components/ui/badge'
import { RefundRequestDialog } from '@/components/refund-request-dialog'
import { formatPrice } from '@/lib/format'
import type { ViewKey, OrderItem } from '@/lib/types'

interface OrdersViewProps {
  onNavigate: (view: ViewKey) => void
}

const TIMELINE = [
  { status: 'PENDING', label: 'Pending', icon: Clock },
  { status: 'AWAITING_PAYMENT', label: 'Awaiting Payment', icon: CreditCard },
  { status: 'PROCESSING', label: 'Processing', icon: Package },
  { status: 'SHIPPED', label: 'Shipped', icon: Truck },
  { status: 'DELIVERED', label: 'Delivered', icon: Package },
]
const TERMINAL_STATUSES = ['CANCELLED', 'FAILED', 'REFUNDED']

export function OrdersView({ onNavigate }: OrdersViewProps) {
  const { data: session, status } = useSession()
  const [orders, setOrders] = React.useState<OrderItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [expanded, setExpanded] = React.useState<string | null>(null)

  const [loadError, setLoadError] = React.useState(false)

  const loadOrders = React.useCallback(() => {
    setLoadError(false)
    return fetch('/api/orders/user', { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load orders')
        return r.json()
      })
      .then((d) => setOrders(d.items || []))
      .catch(() => setLoadError(true))
  }, [])

  React.useEffect(() => {
    if (status === 'authenticated') {
      loadOrders().finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [status, loadOrders])

  if (status === 'loading' || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <EmptyState
          icon={Package}
          title="Sign in to view orders"
          message="Your order history and tracking will appear here once you sign in."
          actionLabel="Sign In"
          onAction={() => window.dispatchEvent(new CustomEvent('fitted:open-auth', { detail: { mode: 'login', message: 'Sign in to view your orders.' } }))}
        />
      </div>
    )
  }

  return (
    <div className="animate-fade-in mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        onClick={() => onNavigate('account')}
        className="flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Account
      </button>
      <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-8">Your Orders</h1>

      {loadError ? (
        <EmptyState
          icon={Package}
          title="Couldn't load your orders"
          message="Something went wrong on our end. Please try again."
          actionLabel="Retry"
          onAction={loadOrders}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          message="When you place an order it will appear here with live tracking."
          actionLabel="Start Shopping"
          onAction={() => onNavigate('collection')}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            let items: Array<{ name: string; size: string; qty: number; price: number }> = []
            try {
              items = JSON.parse(order.itemsJson)
            } catch {
              /* malformed record — render the order with an empty item list rather than crash */
            }
            const estimatedDelivery = order.estimatedDelivery || null
            const tracking = TIMELINE
            const isTerminal = TERMINAL_STATUSES.includes(order.status)
            const currentIdx = tracking.findIndex((t) => t.status === order.status)
            const isOpen = expanded === order.id
            const canRequestRefund = order.paymentStatus === 'PAID' && !order.refund

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-border rounded-xl overflow-hidden"
              >
                {/* Header row */}
                <button
                  onClick={() => setExpanded(isOpen ? null : order.id)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-secondary/30 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold">Order #{order.id.slice(-8).toUpperCase()}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' · '}
                      {items.length} {items.length === 1 ? 'item' : 'items'}
                      {' · '}
                      {formatPrice(order.total)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={order.status === 'REFUNDED' || order.status === 'CANCELLED' || order.status === 'FAILED' ? 'destructive' : 'secondary'}>
                      {order.status.replace('_', ' ')}
                    </Badge>
                    <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                  </div>
                </button>

                {/* Expanded content */}
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="border-t border-border p-5 space-y-5"
                  >
                    {/* Tracking timeline */}
                    {isTerminal ? (
                      <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-4">
                        <Ban className="h-5 w-5 text-muted-foreground" />
                        <p className="text-sm">
                          This order is <span className="font-semibold">{order.status.toLowerCase()}</span>.
                        </p>
                      </div>
                    ) : (
                    <div>
                      <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-4">Tracking</h4>
                      <div className="relative">
                        {tracking.map((step, idx) => {
                          const done = idx <= currentIdx
                          const current = idx === currentIdx
                          return (
                            <div key={step.status} className="flex items-start gap-3 pb-5 last:pb-0 relative">
                              {idx < tracking.length - 1 && (
                                <div
                                  className={`absolute left-[14px] top-7 h-full w-px ${idx < currentIdx ? 'bg-foreground' : 'bg-border'}`}
                                />
                              )}
                              <div
                                className={`relative z-10 h-7 w-7 rounded-full flex items-center justify-center border-2 transition-colors ${
                                  done ? 'bg-foreground border-foreground text-background' : 'bg-background border-border text-muted-foreground'
                                } ${current ? 'ring-2 ring-foreground/20' : ''}`}
                              >
                                <step.icon className="h-3.5 w-3.5" />
                              </div>
                              <div className="pt-0.5">
                                <p className={`text-sm ${done ? 'font-semibold' : 'text-muted-foreground'}`}>{step.label}</p>
                                {current && (
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {order.status === 'DELIVERED' ? 'Delivered' : 'In progress'}
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Estimated delivery: {estimatedDelivery || '3–5 business days'}
                      </p>
                    </div>
                    )}

                    {/* Items */}
                    <div>
                      <h4 className="text-xs tracking-[0.1em] uppercase font-semibold mb-3">Items</h4>
                      <div className="space-y-2">
                        {items.map((item, i) => (
                          <div key={i} className="flex items-center justify-between text-sm border-b border-border/50 pb-2">
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="text-xs text-muted-foreground">
                                Size {item.size} · Qty {item.qty}
                              </p>
                            </div>
                            <span className="font-medium">{formatPrice(item.price * item.qty)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="text-sm space-y-1">
                        <p className="text-muted-foreground">Payment: {order.paymentMethod || 'ABA PayWay'}</p>
                        {order.refund ? (
                          <Badge variant="secondary">Refund {order.refund.status.replace('_', ' ').toLowerCase()}</Badge>
                        ) : canRequestRefund ? (
                          <RefundRequestDialog
                            orderId={order.id}
                            onSubmitted={loadOrders}
                            trigger={
                              <button className="text-xs font-semibold uppercase tracking-[0.1em] underline underline-offset-4 text-muted-foreground hover:text-foreground">
                                Request Refund
                              </button>
                            }
                          />
                        ) : null}
                      </div>
                      <p className="text-lg font-black">{formatPrice(order.total)}</p>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
