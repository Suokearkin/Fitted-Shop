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
  CreditCard,
  Truck,
  Store,
  Zap,
  Tag,
  X,
  Loader2,
  ChevronRight,
  ShoppingCart,
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'
import { useCart } from '@/components/cart-provider'
import {
  Currency,
  EXCHANGE_RATE_KHR,
  formatUSD,
  formatKHR,
  formatPrimary,
  formatSecondary,
} from '@/lib/currency'
import type { ViewKey, CompletedOrder } from '@/lib/types'
import QRCode from 'qrcode'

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

function detectCardBrand(num: string): 'visa' | 'mastercard' | 'unionpay' | null {
  const n = num.replace(/\s/g, '')
  if (!n) return null
  if (/^4/.test(n)) return 'visa'
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(n)) return 'mastercard'
  if (/^62/.test(n)) return 'unionpay'
  return null
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface CheckoutViewProps {
  onNavigate: (view: ViewKey) => void
  onOrderComplete: (order: CompletedOrder) => void
}

export function CheckoutView({ onNavigate, onOrderComplete }: CheckoutViewProps) {
  const { items } = useCart()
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
  const [paymentMethod, setPaymentMethod] = React.useState<'card' | 'khqr'>('card')
  const [card, setCard] = React.useState({ number: '', name: '', expiry: '', cvv: '' })
  const [discountCode, setDiscountCode] = React.useState('')
  const [appliedDiscount, setAppliedDiscount] = React.useState<
    null | { code: string; type: 'percent' | 'fixed'; value: number; label: string }
  >(null)
  const [studentDiscount, setStudentDiscount] = React.useState(false)
  const [qrUrl, setQrUrl] = React.useState('')
  const [countdown, setCountdown] = React.useState(300)
  const [qrExpired, setQrExpired] = React.useState(false)
  const [processing, setProcessing] = React.useState(false)
  const [touched, setTouched] = React.useState<Record<string, boolean>>({})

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
    if (paymentMethod === 'card') {
      const num = card.number.replace(/\s/g, '')
      if (num.length < 13) e.cardNumber = 'Invalid card number'
      if (!card.name.trim()) e.cardName = 'Required'
      if (!/^\d{2}\/\d{2}$/.test(card.expiry)) e.cardExpiry = 'MM/YY'
      if (!/^\d{3,4}$/.test(card.cvv)) e.cardCvv = '3–4 digits'
    }
    return e
  }, [shipping, paymentMethod, card])

  const isValid = Object.keys(errors).length === 0 && items.length > 0

  // KHQR countdown
  React.useEffect(() => {
    if (paymentMethod !== 'khqr') return
    if (countdown <= 0) {
      setQrExpired(true)
      return
    }
    const t = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [paymentMethod, countdown])

  // Generate KHQR code
  React.useEffect(() => {
    if (paymentMethod !== 'khqr') return
    const amountKHR = Math.round(total * EXCHANGE_RATE_KHR)
    const payload = `https://fitted.brand/khqr?merchant=FITTED&mid=FITTED000026&amount=${amountKHR}&currency=KHR&ref=${Date.now()}`
    QRCode.toDataURL(payload, { margin: 1, width: 320, color: { dark: '#0a0a0a', light: '#ffffff' } })
      .then(setQrUrl)
      .catch(() => {})
  }, [paymentMethod, total])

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
    setTouched({
      fullName: true,
      phone: true,
      email: true,
      country: true,
      province: true,
      district: true,
      commune: true,
      streetAddress: true,
      cardNumber: true,
      cardName: true,
      cardExpiry: true,
      cardCvv: true,
    })
    if (!isValid) {
      toast.error('Please complete the required fields')
      return
    }
    setProcessing(true)
    try {
      const est = estimatedDeliveryDate(deliveryMethod)
      const res = await fetch('/api/orders', {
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
        onOrderComplete({
          id: data.orderId,
          orderId: data.orderId,
          email: shipping.email,
          fullName: shipping.fullName,
          total,
          currency: displayCurrency,
          paymentMethod,
          deliveryMethod,
          estimatedDelivery: est,
          items: items.map((i) => ({
            name: i.product.name,
            size: i.size,
            color: i.color,
            qty: i.qty,
            price: i.product.price,
          })),
        })
      } else {
        toast.error('Order failed. Please try again.')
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
              {/* Method selector */}
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                <button
                  onClick={() => setPaymentMethod('card')}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3.5 text-sm font-semibold transition-colors ${
                    paymentMethod === 'card'
                      ? 'border-foreground bg-secondary/50'
                      : 'border-border hover:border-foreground/40'
                  }`}
                >
                  <CreditCard className="h-4 w-4" />
                  Card
                </button>
                <button
                  onClick={() => {
                    setPaymentMethod('khqr')
                    setCountdown(300)
                    setQrExpired(false)
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3.5 text-sm font-semibold transition-colors ${
                    paymentMethod === 'khqr'
                      ? 'border-foreground bg-secondary/50'
                      : 'border-border hover:border-foreground/40'
                  }`}
                >
                  KHQR
                </button>
              </div>

              {paymentMethod === 'card' ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-1">
                    {(['visa', 'mastercard', 'unionpay'] as const).map((b) => (
                      <BrandBadge key={b} brand={b} dim={detectCardBrand(card.number) !== b} />
                    ))}
                  </div>
                  <Field
                    label="Card Number"
                    required
                    value={card.number}
                    onChange={(v) =>
                      setCard({
                        ...card,
                        number: v
                          .replace(/\s/g, '')
                          .replace(/(\d{4})(?=\d)/g, '$1 ')
                          .slice(0, 19),
                      })
                    }
                    onBlur={() => setTouched({ ...touched, cardNumber: true })}
                    error={touched.cardNumber ? errors.cardNumber : ''}
                    placeholder="1234 5678 9012 3456"
                    inputMode="numeric"
                  />
                  <Field
                    label="Cardholder Name"
                    required
                    value={card.name}
                    onChange={(v) => setCard({ ...card, name: v })}
                    onBlur={() => setTouched({ ...touched, cardName: true })}
                    error={touched.cardName ? errors.cardName : ''}
                    placeholder="As shown on card"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Field
                      label="Expiry Date"
                      required
                      value={card.expiry}
                      onChange={(v) => {
                        let val = v.replace(/\D/g, '').slice(0, 4)
                        if (val.length >= 3) val = val.slice(0, 2) + '/' + val.slice(2)
                        setCard({ ...card, expiry: val })
                      }}
                      onBlur={() => setTouched({ ...touched, cardExpiry: true })}
                      error={touched.cardExpiry ? errors.cardExpiry : ''}
                      placeholder="MM/YY"
                      inputMode="numeric"
                    />
                    <Field
                      label="CVV"
                      required
                      value={card.cvv}
                      onChange={(v) => setCard({ ...card, cvv: v.replace(/\D/g, '').slice(0, 4) })}
                      onBlur={() => setTouched({ ...touched, cardCvv: true })}
                      error={touched.cardCvv ? errors.cardCvv : ''}
                      placeholder="•••"
                      inputMode="numeric"
                    />
                  </div>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    Encrypted & secured. We never store your card details.
                  </p>
                </div>
              ) : (
                <KHQRPanel
                  qrUrl={qrUrl}
                  total={total}
                  countdown={countdown}
                  expired={qrExpired}
                  onRegenerate={() => {
                    setCountdown(300)
                    setQrExpired(false)
                  }}
                  onConfirm={placeOrder}
                  processing={processing}
                />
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
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-foreground text-background text-[10px] font-bold flex items-center justify-center">
                        {item.qty}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.color && <span>{item.color}</span>}
                        {item.color && ' · '}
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

              {/* Place order (desktop) */}
              <div className="px-5 py-4 border-t border-border hidden lg:block">
                <button
                  onClick={placeOrder}
                  disabled={processing || !isValid || (paymentMethod === 'khqr')}
                  className="flex w-full h-12 items-center justify-center gap-2 bg-foreground text-background text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing…
                    </>
                  ) : paymentMethod === 'khqr' ? (
                    'Complete KHQR payment'
                  ) : (
                    <>
                      Place Order
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </button>
                {paymentMethod === 'khqr' && (
                  <p className="mt-2 text-[11px] text-muted-foreground text-center">
                    Scan the KHQR code above to pay.
                  </p>
                )}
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
            disabled={processing || !isValid || (paymentMethod === 'khqr')}
            className="flex h-12 items-center justify-center gap-2 bg-foreground text-background px-6 text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : paymentMethod === 'khqr' ? (
              'Awaiting QR'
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
  return (
    <div className={className}>
      <label className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
        {label} {required && <span className="text-foreground">*</span>}
      </label>
      <input
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        className={`w-full bg-transparent border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring transition-colors ${
          error ? 'border-destructive' : 'border-border focus:border-foreground'
        }`}
      />
      {error && <p className="mt-1 text-[11px] text-destructive">{error}</p>}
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
  return (
    <div>
      <label className="text-xs tracking-[0.1em] uppercase text-muted-foreground mb-2 block">
        {label} {required && <span className="text-foreground">*</span>}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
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
      className={`h-5 w-5 shrink-0 rounded border flex items-center justify-center transition-colors ${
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

function BrandBadge({ brand, dim }: { brand: 'visa' | 'mastercard' | 'unionpay'; dim: boolean }) {
  const labels = { visa: 'VISA', mastercard: 'MC', unionpay: 'UP' }
  return (
    <span
      className={`h-7 px-2 rounded-md border border-border text-[10px] font-black tracking-wider flex items-center justify-center transition-opacity ${
        dim ? 'opacity-35' : 'opacity-100'
      }`}
    >
      {labels[brand]}
    </span>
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

function KHQRPanel({
  qrUrl,
  total,
  countdown,
  expired,
  onRegenerate,
  onConfirm,
  processing,
}: {
  qrUrl: string
  total: number
  countdown: number
  expired: boolean
  onRegenerate: () => void
  onConfirm: () => void
  processing: boolean
}) {
  const mins = Math.floor(Math.max(0, countdown) / 60)
  const secs = Math.max(0, countdown) % 60
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center rounded-2xl border border-border p-6">
        {qrUrl && !expired ? (
          <>
            <img src={qrUrl} alt="KHQR payment code" className="h-56 w-56 bg-white p-2 rounded-lg" />
            <div className="mt-4 w-full text-center">
              <p className="text-sm font-bold tracking-tight">FITTED®</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground max-w-xs mx-auto">
                <div className="text-left">
                  <p className="text-[10px] uppercase tracking-[0.1em]">Merchant ID</p>
                  <p className="text-foreground font-medium">FITTED000026</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.1em]">Currency</p>
                  <p className="text-foreground font-medium">KHR</p>
                </div>
              </div>
              <div className="mt-2 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Amount</p>
                <p className="text-lg font-black tracking-tight">{formatKHR(total)}</p>
                <p className="text-[11px] text-muted-foreground">≈ {formatUSD(total)}</p>
              </div>
            </div>
          </>
        ) : expired ? (
          <div className="h-56 w-56 flex flex-col items-center justify-center text-center gap-3">
            <p className="text-sm font-semibold">QR code expired</p>
            <button
              onClick={onRegenerate}
              className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] border border-foreground hover:bg-foreground hover:text-background transition-colors"
            >
              Regenerate
            </button>
          </div>
        ) : (
          <div className="h-56 w-56 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      {!expired && (
        <p className="text-center text-sm text-muted-foreground">
          Payment expires in:{' '}
          <span className="font-mono font-semibold text-foreground">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>{' '}
          minutes
        </p>
      )}

      <button
        onClick={onConfirm}
        disabled={processing || expired}
        className="flex w-full h-12 items-center justify-center gap-2 bg-foreground text-background text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying…
          </>
        ) : (
          <>
            <Check className="h-4 w-4" />
            I have completed payment
          </>
        )}
      </button>
      <p className="text-[11px] text-muted-foreground text-center">
        Open your banking app, scan the code, and confirm the transfer.
      </p>
    </div>
  )
}
