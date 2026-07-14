'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  BadgeCheck,
  RefreshCw,
  Headset,
  Check,
  Banknote,
  Truck,
  Store,
  Zap,
  Tag,
  X,
  Loader2,
  ChevronRight,
  ShoppingCart,
  QrCode,
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'
import { useCart } from '@/components/cart-provider'
import {
  Currency,
  formatPrimary,
  formatSecondary,
} from '@/lib/currency'
import { productImageSrc, handleProductImageError } from '@/lib/image'
import type { ViewKey, CompletedOrder } from '@/lib/types'
import type { PaywayPaymentOption } from '@/lib/payway'

// Cash on Delivery is a checkout-only concept — it never touches the PayWay
// integration, so it's added as a sibling to (not a member of) PaywayPaymentOption.
type CheckoutPaymentMethod = PaywayPaymentOption | 'cod'

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const DELIVERY_METHODS = [
  {
    id: 'standard',
    label: 'Standard Delivery',
    desc: '3–5 Business Days',
    cost: 3.5,
    freeOver: 99,
    days: 5,
    icon: Truck,
  },
  {
    id: 'express',
    label: 'Express Delivery',
    desc: '1–2 Business Days',
    cost: 8,
    freeOver: null,
    days: 2,
    icon: Zap,
  },
  {
    id: 'pickup',
    label: 'Store Pickup',
    desc: 'Ready in 24 hours',
    cost: 0,
    freeOver: null,
    days: 1,
    icon: Store,
  },
] as const

const PROMO_CODES: Record<string, { type: 'percent' | 'fixed'; value: number; label: string }> = {
  FITTED10: { type: 'percent', value: 10, label: '10% off your order' },
  WELCOME10: { type: 'percent', value: 10, label: 'Welcome offer — 10% off' },
  GIFT50: { type: 'fixed', value: 50, label: 'Gift card — $50.00 off' },
  FW26: { type: 'percent', value: 15, label: 'FW26 drop — 15% off' },
}

const COUNTRIES = [
  'Cambodia',
  'United States',
  'United Kingdom',
  'France',
  'Japan',
  'Singapore',
  'Thailand',
  'Vietnam',
  'Australia',
  'Canada',
  'South Korea',
  'China',
]

function estimatedDeliveryDate(methodId: string): string {
  const m = DELIVERY_METHODS.find((d) => d.id === methodId) || DELIVERY_METHODS[0]
  const d = new Date()
  d.setDate(d.getDate() + m.days)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface CheckoutViewProps {
  onNavigate: (view: ViewKey) => void
  onOrderComplete: (order: CompletedOrder) => void
}

export function CheckoutView({ onNavigate, onOrderComplete }: CheckoutViewProps) {
  const { items, clear } = useCart()
  const { data: session } = useSession()

  const [displayCurrency, setDisplayCurrency] = React.useState<Currency>('USD')
  const [shipping, setShipping] = React.useState({
    fullName: '',
    phone: '',
    email: '',
    country: 'Cambodia',
    province: '',
    district: '',
    commune: '',
    streetAddress: '',
    postalCode: '',
    deliveryNotes: '',
    saveAddress: true,
  })
  const [deliveryMethod, setDeliveryMethod] = React.useState<string>('standard')
  const [paymentMethod, setPaymentMethod] = React.useState<CheckoutPaymentMethod>('cod')
  const [discountCode, setDiscountCode] = React.useState('')
  const [appliedDiscount, setAppliedDiscount] = React.useState<
    null | { code: string; type: 'percent' | 'fixed'; value: number; label: string }
  >(null)
  const [studentDiscount, setStudentDiscount] = React.useState(false)
  const [processing, setProcessing] = React.useState(false)
  const [touched, setTouched] = React.useState<Record<string, boolean>>({})
  const [qrPayment, setQrPayment] = React.useState<
    null | { orderId: string; qrImage?: string; checkoutQrUrl?: string; qrString?: string; abapayDeeplink?: string }
  >(null)
  const [qrStatus, setQrStatus] = React.useState<'awaiting' | 'paid' | 'failed' | 'timeout'>('awaiting')
  const isCod = paymentMethod === 'cod'

  // Prefill from session
  React.useEffect(() => {
    if (session?.user) {
      setShipping((s) => ({
        ...s,
        fullName: s.fullName || session.user.name || '',
        email: s.email || session.user.email || '',
      }))
    }
  }, [session])

  // Totals
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.product.price, 0)
  const method = DELIVERY_METHODS.find((m) => m.id === deliveryMethod) || DELIVERY_METHODS[0]
  const shippingCost =
    method.cost === 0
      ? 0
      : method.freeOver && subtotal >= method.freeOver
        ? 0
        : method.cost
  const discountAmount = studentDiscount
    ? subtotal * 0.1
    : appliedDiscount
      ? appliedDiscount.type === 'percent'
        ? (subtotal * appliedDiscount.value) / 100
        : Math.min(appliedDiscount.value, subtotal)
      : 0
  const tax = 0
  const total = Math.max(0, subtotal - discountAmount + shippingCost + tax)

  // Validation
  const errors = React.useMemo(() => {
    const e: Record<string, string> = {}
    if (!shipping.fullName.trim()) e.fullName = 'Required'
    if (!shipping.phone.trim()) e.phone = 'Required'
    else if (!/^[+\d][\d\s-]{6,}$/.test(shipping.phone.trim())) e.phone = 'Invalid phone'
    if (!shipping.email.trim()) e.email = 'Required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email)) e.email = 'Invalid email'
    if (!shipping.country) e.country = 'Required'
    if (!shipping.province.trim()) e.province = 'Required'
    if (!shipping.district.trim()) e.district = 'Required'
    if (!shipping.commune.trim()) e.commune = 'Required'
    if (!shipping.streetAddress.trim()) e.streetAddress = 'Required'
    return e
  }, [shipping])

  const isValid = Object.keys(errors).length === 0 && items.length > 0

  // Poll for the webhook-driven payment result while showing a PayWay QR in-page.
  // Capped at 100 attempts (~5 minutes) so a customer is never left waiting forever —
  // after that we surface a timeout state with Retry Payment / Return to Checkout.
  const QR_MAX_POLL_ATTEMPTS = 100
  React.useEffect(() => {
    if (!qrPayment || qrStatus !== 'awaiting') return
    let attempts = 0
    const t = setInterval(async () => {
      attempts += 1
      try {
        const res = await fetch(`/api/orders/${qrPayment.orderId}`)
        if (res.ok) {
          const data = await res.json()
          if (data.paymentStatus === 'PAID') {
            setQrStatus('paid')
            onOrderComplete({
              id: qrPayment.orderId,
              orderId: qrPayment.orderId,
              email: shipping.email,
              fullName: shipping.fullName,
              total,
              currency: displayCurrency,
              paymentMethod,
              deliveryMethod,
              estimatedDelivery: estimatedDeliveryDate(deliveryMethod),
              createdAt: data.createdAt,
              items: items.map((i) => ({ name: i.product.name, size: i.size, qty: i.qty, price: i.product.price })),
            })
            return
          }
          if (data.paymentStatus === 'FAILED' || data.paymentStatus === 'CANCELLED') {
            setQrStatus('failed')
            return
          }
        }
      } catch {
        /* keep polling */
      }
      if (attempts >= QR_MAX_POLL_ATTEMPTS) {
        setQrStatus('timeout')
      }
    }, 3000)
    return () => clearInterval(t)
  }, [qrPayment, qrStatus, shipping.email, shipping.fullName, total, displayCurrency, paymentMethod, deliveryMethod, items, onOrderComplete])

  // Retry: request a fresh QR for the same order (no new order/duplicate charge).
  async function retryQrPayment() {
    if (!qrPayment) return
    setProcessing(true)
    try {
      const paywayRes = await fetch('/api/payments/payway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId: qrPayment.orderId, paymentOption: paymentMethod }),
      })
      const paywayData = await paywayRes.json()
      if (!paywayRes.ok) {
        toast.error(paywayData.error || 'Could not restart payment. Please try again.')
        return
      }
      setQrPayment({
        orderId: qrPayment.orderId,
        qrImage: paywayData.qrImage,
        checkoutQrUrl: paywayData.checkoutQrUrl,
        qrString: paywayData.qrString,
        abapayDeeplink: paywayData.abapayDeeplink,
      })
      setQrStatus('awaiting')
    } catch {
      toast.error('Network error — please try again')
    } finally {
      setProcessing(false)
    }
  }

  function returnToCheckoutFromQr() {
    setQrPayment(null)
    setQrStatus('awaiting')
  }

  function applyDiscount() {
    const code = discountCode.trim().toUpperCase()
    if (!code) return
    if (studentDiscount) {
      toast.error('Student discount is active — remove it to apply a code')
      return
    }
    const promo = PROMO_CODES[code]
    if (!promo) {
      toast.error('Invalid promo or gift code')
      return
    }
    setAppliedDiscount({ code, ...promo })
    toast.success(`${code} applied — ${promo.label}`)
  }

  function removeDiscount() {
    setAppliedDiscount(null)
    setDiscountCode('')
  }

  async function placeOrder() {
    if (processing || !!qrPayment) return // prevent duplicate order/payment creation
    setTouched({
      fullName: true,
      phone: true,
      email: true,
      country: true,
      province: true,
      district: true,
      commune: true,
      streetAddress: true,
    })
    if (!isValid) {
      toast.error('Please complete the required fields')
      return
    }
    setProcessing(true)
    try {
      const est = estimatedDeliveryDate(deliveryMethod)
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: shipping.email,
          fullName: shipping.fullName,
          phone: shipping.phone,
          country: shipping.country,
          province: shipping.province,
          district: shipping.district,
          commune: shipping.commune,
          streetAddress: shipping.streetAddress,
          postalCode: shipping.postalCode,
          deliveryNotes: shipping.deliveryNotes,
          saveAddress: shipping.saveAddress,
          deliveryMethod,
          paymentMethod,
          discountCode: appliedDiscount?.code || (studentDiscount ? 'STUDENT10' : null),
          discountAmount,
          currency: displayCurrency,
          estimatedDelivery: est,
          total,
          items: items.map((i) => ({
            productId: i.product.id,
            name: i.product.name,
            size: i.size,
            qty: i.qty,
            price: i.product.price,
          })),
        }),
      })
      if (!orderRes.ok) {
        toast.error('Order failed. Please try again.')
        return
      }
      const { orderId } = await orderRes.json()

      // Cash on Delivery never touches PayWay — the order is created with
      // paymentStatus PENDING (the API's default) and the customer is done.
      if (isCod) {
        await clear()
        onOrderComplete({
          id: orderId,
          orderId,
          email: shipping.email,
          fullName: shipping.fullName,
          total,
          currency: displayCurrency,
          paymentMethod,
          deliveryMethod,
          estimatedDelivery: est,
          createdAt: new Date().toISOString(),
          items: items.map((i) => ({ name: i.product.name, size: i.size, qty: i.qty, price: i.product.price })),
        })
        return
      }

      const paywayRes = await fetch('/api/payments/payway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId, paymentOption: paymentMethod }),
      })
      const paywayData = await paywayRes.json()
      if (!paywayRes.ok) {
        toast.error(paywayData.error || 'Could not start payment. Please try again.')
        return
      }

      if (paywayData.mode === 'qr') {
        setQrPayment({
          orderId,
          qrImage: paywayData.qrImage,
          checkoutQrUrl: paywayData.checkoutQrUrl,
          qrString: paywayData.qrString,
          abapayDeeplink: paywayData.abapayDeeplink,
        })
        setQrStatus('awaiting')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setProcessing(false)
    }
  }

  // Empty cart guard
  if (items.length === 0) {
    return (
      <div className="animate-fade-in mx-auto max-w-2xl px-4 sm:px-6 py-24 text-center">
        <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-5 text-2xl font-black tracking-tight">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Add a piece from the FW26 collection to begin checkout.
        </p>
        <button
          onClick={() => onNavigate('collection')}
          className="mt-7 inline-flex h-12 items-center justify-center bg-foreground px-8 text-sm font-semibold uppercase tracking-[0.1em] text-background hover:bg-foreground/90"
        >
          Explore Collection
        </button>
      </div>
    )
  }

  return (
    <div className="animate-fade-in pb-28 lg:pb-12">
      {/* Top bar */}
      <div className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <span className="text-lg font-black tracking-tight">
            FITTED<sup className="text-[0.55em] align-super font-bold">®</sup>
          </span>
          <span className="flex items-center gap-1.5 text-xs tracking-[0.1em] uppercase text-muted-foreground">
            <Lock className="h-3.5 w-3.5" />
            Secure
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Heading + currency switch */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.15em] uppercase text-muted-foreground">Checkout</p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-black tracking-tight">Complete your order</h1>
          </div>
          <CurrencySwitch value={displayCurrency} onChange={setDisplayCurrency} />
        </div>

        <div className="grid lg:grid-cols-[1fr_400px] gap-8 lg:gap-12">
          {/* LEFT: forms */}
          <div className="space-y-8">
            {/* Shipping */}
            <Section number="01" title="Shipping Information">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field
                  label="Full Name"
                  required
                  value={shipping.fullName}
                  onChange={(v) => setShipping({ ...shipping, fullName: v })}
                  onBlur={() => setTouched({ ...touched, fullName: true })}
                  error={touched.fullName ? errors.fullName : ''}
                />
                <Field
                  label="Phone Number"
                  required
                  value={shipping.phone}
                  onChange={(v) => setShipping({ ...shipping, phone: v })}
                  onBlur={() => setTouched({ ...touched, phone: true })}
                  error={touched.phone ? errors.phone : ''}
                  placeholder="+855 12 345 678"
                />
                <Field
                  label="Email"
                  required
                  type="email"
                  value={shipping.email}
                  onChange={(v) => setShipping({ ...shipping, email: v })}
                  onBlur={() => setTouched({ ...touched, email: true })}
                  error={touched.email ? errors.email : ''}
                  className="sm:col-span-2"
                />
                <SelectField
                  label="Country"
                  required
                  value={shipping.country}
                  onChange={(v) => setShipping({ ...shipping, country: v })}
                  options={COUNTRIES}
                />
                <Field
                  label="Province / City"
                  required
                  value={shipping.province}
                  onChange={(v) => setShipping({ ...shipping, province: v })}
                  onBlur={() => setTouched({ ...touched, province: true })}
                  error={touched.province ? errors.province : ''}
                />
                <Field
                  label="District"
                  required
                  value={shipping.district}
                  onChange={(v) => setShipping({ ...shipping, district: v })}
                  onBlur={() => setTouched({ ...touched, district: true })}
                  error={touched.district ? errors.district : ''}
                />
                <Field
                  label="Commune"
                  required
                  value={shipping.commune}
                  onChange={(v) => setShipping({ ...shipping, commune: v })}
                  onBlur={() => setTouched({ ...touched, commune: true })}
                  error={touched.commune ? errors.commune : ''}
                />
                <Field
                  label="Street Address"
                  required
                  value={shipping.streetAddress}
                  onChange={(v) => setShipping({ ...shipping, streetAddress: v })}
                  onBlur={() => setTouched({ ...touched, streetAddress: true })}
                  error={touched.streetAddress ? errors.streetAddress : ''}
                  className="sm:col-span-2"
                />
                <Field
                  label="Postal Code (optional)"
                  value={shipping.postalCode}
                  onChange={(v) => setShipping({ ...shipping, postalCode: v })}
                />
                <div className="sm:col-span-2">
                  <label className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
                    Delivery Notes
                  </label>
                  <textarea
                    rows={2}
                    value={shipping.deliveryNotes}
                    onChange={(e) => setShipping({ ...shipping, deliveryNotes: e.target.value })}
                    placeholder="Leave instructions for the courier (optional)"
                    className="w-full resize-none bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>
              <label className="mt-4 flex items-center gap-2.5 cursor-pointer select-none">
                <Checkbox
                  checked={shipping.saveAddress}
                  onChange={(v) => setShipping({ ...shipping, saveAddress: v })}
                />
                <span className="text-sm">Save this address for next time</span>
              </label>
            </Section>

            {/* Delivery method */}
            <Section number="02" title="Delivery Method">
              <div className="space-y-2.5">
                {DELIVERY_METHODS.map((m) => {
                  const active = deliveryMethod === m.id
                  const cost =
                    m.cost === 0
                      ? 0
                      : m.freeOver && subtotal >= m.freeOver
                        ? 0
                        : m.cost
                  return (
                    <button
                      key={m.id}
                      onClick={() => setDeliveryMethod(m.id)}
                      className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-foreground bg-secondary/50'
                          : 'border-border hover:border-foreground/40'
                      }`}
                    >
                      <m.icon className="h-5 w-5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">{m.label}</p>
                        <p className="text-xs text-muted-foreground">{m.desc}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">
                          {cost === 0 ? 'Free' : formatPrimary(cost, displayCurrency)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Est. {estimatedDeliveryDate(m.id)}
                        </p>
                      </div>
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                          active ? 'border-foreground bg-foreground' : 'border-border'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </Section>

            {/* Payment method */}
            <Section number="03" title="Payment Method">
              {qrPayment ? (
                <PaywayQrPanel
                  qrPayment={qrPayment}
                  status={qrStatus}
                  onRetry={retryQrPayment}
                  onReturnToCheckout={returnToCheckoutFromQr}
                  retrying={processing}
                />
              ) : (
                <>
                  {/* Method selector */}
                  <div
                    role="radiogroup"
                    aria-label="Payment method"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5"
                  >
                    {(
                      [
                        {
                          value: 'cod' as const,
                          label: 'Cash on Delivery',
                          description: 'Pay with cash when your order is delivered.',
                          icon: Banknote,
                        },
                        {
                          value: 'abapay_khqr_deeplink' as const,
                          label: 'ABA KHQR',
                          description: 'Scan to pay instantly with ABA Mobile or any KHQR app.',
                          icon: QrCode,
                        },
                      ]
                    ).map((m) => {
                      const checked = paymentMethod === m.value
                      return (
                        <label
                          key={m.value}
                          className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background ${
                            checked
                              ? 'border-foreground bg-secondary/50'
                              : 'border-border hover:border-foreground/40 hover:bg-secondary/20'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={m.value}
                            checked={checked}
                            onChange={() => setPaymentMethod(m.value)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              checked ? 'border-foreground' : 'border-border'
                            }`}
                          >
                            {checked && <span className="h-2 w-2 rounded-full bg-foreground" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 text-sm font-semibold">
                              <m.icon className="h-4 w-4 shrink-0" />
                              {m.label}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {m.description}
                            </span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    {isCod
                      ? 'Pay with cash when your order is delivered.'
                      : "You'll complete payment via ABA KHQR. We never see or store your payment details."}
                  </p>
                </>
              )}
            </Section>

            {/* Trust */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[
                { icon: ShieldCheck, label: 'Secure Checkout' },
                { icon: Lock, label: 'SSL Encrypted' },
                { icon: BadgeCheck, label: '100% Authentic' },
                { icon: RefreshCw, label: '14-Day Returns' },
              ].map((t) => (
                <div
                  key={t.label}
                  className="flex flex-col items-center gap-2 border border-border rounded-xl p-4 text-center"
                >
                  <t.icon className="h-5 w-5" />
                  <span className="text-[11px] tracking-[0.05em] uppercase text-muted-foreground leading-tight">
                    {t.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Headset className="h-4 w-4" />
              Need help? Email hello@fitted.brand — we reply within 48 hours.
            </div>
          </div>

          {/* RIGHT: sticky summary */}
          <aside className="lg:sticky lg:top-24 self-start">
            <div className="rounded-2xl border border-border bg-secondary/30">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-sm font-bold tracking-[0.1em] uppercase">Order Summary</h2>
              </div>

              {/* Items */}
              <div className="px-5 py-4 space-y-4 max-h-72 overflow-y-auto scrollbar-thin">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-muted rounded-md">
                      <img
                        src={productImageSrc(item.product.images, 0)}
                        alt={item.product.name}
                        onError={handleProductImageError}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-foreground text-background text-[10px] font-bold flex items-center justify-center">
                        {item.qty}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        <span>Size {item.size}</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Unit {formatPrimary(item.product.price, displayCurrency)}
                      </p>
                    </div>
                    <span className="text-sm font-semibold whitespace-nowrap">
                      {formatPrimary(item.product.price * item.qty, displayCurrency)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Discount */}
              <div className="px-5 py-4 border-t border-border">
                {appliedDiscount ? (
                  <div className="flex items-center justify-between rounded-lg bg-foreground/[0.04] dark:bg-foreground/[0.06] px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Tag className="h-3.5 w-3.5 shrink-0" />
                      <span className="text-xs font-semibold truncate">{appliedDiscount.code}</span>
                      <span className="text-xs text-muted-foreground truncate">
                        {appliedDiscount.label}
                      </span>
                    </div>
                    <button onClick={removeDiscount} className="p-1 hover:opacity-60" aria-label="Remove discount">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : studentDiscount ? (
                  <div className="flex items-center justify-between rounded-lg bg-foreground/[0.04] dark:bg-foreground/[0.06] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Tag className="h-3.5 w-3.5" />
                      <span className="text-xs font-semibold">STUDENT10</span>
                      <span className="text-xs text-muted-foreground">Student — 10% off</span>
                    </div>
                    <button
                      onClick={() => setStudentDiscount(false)}
                      className="p-1 hover:opacity-60"
                      aria-label="Remove discount"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && applyDiscount()}
                      placeholder="Promo or gift code"
                      className="flex-1 min-w-0 bg-transparent border border-border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <button
                      onClick={applyDiscount}
                      className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] border border-foreground hover:bg-foreground hover:text-background transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                )}
                <label className="mt-3 flex items-center gap-2.5 cursor-pointer select-none">
                  <Checkbox checked={studentDiscount} onChange={(v) => {
                    setStudentDiscount(v)
                    if (v && appliedDiscount) {
                      setAppliedDiscount(null)
                      setDiscountCode('')
                    }
                  }} />
                  <span className="text-xs text-muted-foreground">
                    Student discount — 10% off (verified)
                  </span>
                </label>
              </div>

              {/* Totals */}
              <div className="px-5 py-4 border-t border-border space-y-2.5 text-sm">
                <SummaryRow label="Subtotal" usd={subtotal} currency={displayCurrency} />
                {discountAmount > 0 && (
                  <SummaryRow
                    label="Discount"
                    usd={-discountAmount}
                    currency={displayCurrency}
                    accent="text-foreground"
                  />
                )}
                <SummaryRow
                  label="Shipping"
                  usd={shippingCost}
                  currency={displayCurrency}
                  freeLabel={shippingCost === 0 ? 'Free' : undefined}
                />
                <SummaryRow label="Tax" usd={tax} currency={displayCurrency} freeLabel="$0.00" />
                <div className="pt-3 mt-1 border-t border-border flex items-baseline justify-between">
                  <span className="text-sm font-bold tracking-[0.05em] uppercase">Total</span>
                  <div className="text-right">
                    <p className="text-xl font-black tracking-tight">
                      {formatPrimary(total, displayCurrency)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      ≈ {formatSecondary(total, displayCurrency)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment method + status */}
              <div className="px-5 py-4 border-t border-border space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-semibold">{isCod ? 'Cash on Delivery' : 'ABA KHQR'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Payment Status</span>
                  <span className="font-semibold">{isCod ? 'Pending' : 'Waiting for Payment'}</span>
                </div>
                <p className="pt-1 text-[11px] text-muted-foreground">
                  {isCod
                    ? 'You will pay when your order is delivered.'
                    : 'Scan the KHQR code to complete payment and confirm your order.'}
                </p>
              </div>

              {/* Place order (desktop) */}
              <div className="px-5 py-4 border-t border-border hidden lg:block">
                <button
                  onClick={placeOrder}
                  disabled={processing || !isValid || !!qrPayment}
                  className="flex w-full h-12 items-center justify-center gap-2 bg-foreground text-background text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {isCod ? 'Placing order…' : 'Generating QR code…'}
                    </>
                  ) : qrPayment ? (
                    'Awaiting payment'
                  ) : (
                    <>
                      Place Order
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  SSL encrypted · 14-day returns
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile sticky place-order bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-border bg-background">
        <div
          className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center gap-4"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex-1 min-w-0">
            <p className="text-[10px] tracking-[0.1em] uppercase text-muted-foreground">Total</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black tracking-tight">
                {formatPrimary(total, displayCurrency)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                ≈ {formatSecondary(total, displayCurrency)}
              </span>
            </div>
          </div>
          <button
            onClick={placeOrder}
            disabled={processing || !isValid || !!qrPayment}
            className="flex h-12 items-center justify-center gap-2 bg-foreground text-background px-6 text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {processing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isCod ? 'Placing order…' : 'Generating QR…'}
              </>
            ) : qrPayment ? (
              'Awaiting payment'
            ) : (
              'Place Order'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Section({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        <span className="text-xs tracking-[0.15em] uppercase text-muted-foreground">{number}</span>
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      </div>
      <div className="rounded-2xl border border-border p-5">{children}</div>
    </section>
  )
}

function Field({
  label,
  value,
  onChange,
  onBlur,
  error,
  required,
  type = 'text',
  placeholder,
  className,
  inputMode,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  onBlur?: () => void
  error?: string
  required?: boolean
  type?: string
  placeholder?: string
  className?: string
  inputMode?: 'numeric' | 'text' | 'email'
}) {
  const id = `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const errorId = `${id}-error`
  return (
    <div className={className}>
      <label htmlFor={id} className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
        {label} {required && <span className="text-foreground">*</span>}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className={`w-full bg-transparent border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
          error ? 'border-destructive' : 'border-border focus:border-foreground'
        }`}
      />
      {error && <p id={errorId} className="mt-1 text-[11px] text-destructive">{error}</p>}
    </div>
  )
}

function SelectField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
  required?: boolean
}) {
  const id = `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <div>
      <label htmlFor={id} className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
        {label} {required && <span className="text-foreground">*</span>}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-transparent border border-border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-background text-foreground">
            {o}
          </option>
        ))}
      </select>
    </div>
  )
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`h-5 w-5 shrink-0 rounded border flex items-center justify-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        checked ? 'bg-foreground text-background border-foreground' : 'border-border'
      }`}
    >
      {checked && <Check className="h-3.5 w-3.5" />}
    </button>
  )
}

function CurrencySwitch({ value, onChange }: { value: Currency; onChange: (c: Currency) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-border p-0.5">
      {(['USD', 'KHR'] as Currency[]).map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          className={`px-4 py-1.5 text-xs font-semibold tracking-[0.1em] uppercase rounded-full transition-colors ${
            value === c ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  )
}

function SummaryRow({
  label,
  usd,
  currency,
  freeLabel,
  accent,
}: {
  label: string
  usd: number
  currency: Currency
  freeLabel?: string
  accent?: string
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <div className="text-right">
        <span className={`font-medium ${accent || ''}`}>
          {freeLabel !== undefined && usd === 0 ? freeLabel : formatPrimary(usd, currency)}
        </span>
        {usd !== 0 && (
          <span className="ml-2 text-[11px] text-muted-foreground">
            ≈ {formatSecondary(usd, currency)}
          </span>
        )}
      </div>
    </div>
  )
}

function PaywayQrPanel({
  qrPayment,
  status,
  onRetry,
  onReturnToCheckout,
  retrying,
}: {
  qrPayment: { qrImage?: string; checkoutQrUrl?: string; qrString?: string; abapayDeeplink?: string }
  status: 'awaiting' | 'paid' | 'failed' | 'timeout'
  onRetry: () => void
  onReturnToCheckout: () => void
  retrying: boolean
}) {
  const qrSrc = qrPayment.qrImage || qrPayment.checkoutQrUrl
  const needsRecovery = status === 'failed' || status === 'timeout'
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center rounded-2xl border border-border p-6">
        {needsRecovery ? (
          <div className="h-56 w-56 flex flex-col items-center justify-center text-center gap-3">
            <p className="text-sm font-semibold">
              {status === 'timeout' ? "We couldn't confirm your payment in time" : "Payment didn't go through"}
            </p>
            <p className="text-xs text-muted-foreground">
              {status === 'timeout'
                ? 'The QR code may have expired. No charge was made — you can generate a new one or go back to checkout.'
                : 'No charge was made. You can try again or go back to checkout.'}
            </p>
          </div>
        ) : qrSrc ? (
          <img
            src={qrSrc}
            alt="ABA PayWay QR code"
            className="h-56 w-56 bg-white p-2 rounded-lg"
          />
        ) : (
          <div className="h-56 w-56 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {status === 'awaiting' && (
        <p className="text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Waiting for payment confirmation…
        </p>
      )}
      {qrPayment.abapayDeeplink && status === 'awaiting' && (
        <a
          href={qrPayment.abapayDeeplink}
          className="flex w-full h-12 items-center justify-center gap-2 border border-foreground text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground hover:text-background transition-colors"
        >
          <Check className="h-4 w-4" />
          Open in ABA Mobile
        </a>
      )}
      {status === 'awaiting' && (
        <p className="text-[11px] text-muted-foreground text-center">
          Open your banking app, scan the code, and confirm the transfer. This updates automatically —
          don&apos;t close this tab while your payment is processing.
        </p>
      )}

      {needsRecovery && (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="flex flex-1 h-11 items-center justify-center gap-2 bg-foreground text-background text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-50"
          >
            {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Retry Payment'}
          </button>
          <button
            type="button"
            onClick={onReturnToCheckout}
            disabled={retrying}
            className="flex flex-1 h-11 items-center justify-center gap-2 border border-border text-sm font-semibold uppercase tracking-[0.1em] hover:bg-muted transition-colors disabled:opacity-50"
          >
            Return to Checkout
          </button>
        </div>
      )}
    </div>
  )
}
