'use client'

import { X, ArrowRight } from 'lucide-react'
import type { ViewKey } from '@/lib/types'

export function PaymentFailedView({ onNavigate }: { onNavigate: (view: ViewKey) => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <X className="h-9 w-9" strokeWidth={3} />
      </div>
      <h1 className="mt-6 text-3xl font-black tracking-tight">Payment didn&apos;t go through</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Your card or payment method was declined. Your cart is still saved — you can try again with
        a different payment method.
      </p>
      <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={() => onNavigate('checkout')}
          className="flex h-12 items-center justify-center gap-2 bg-foreground px-8 text-sm font-semibold uppercase tracking-[0.1em] text-background hover:bg-foreground/90 transition-colors"
        >
          Retry Payment
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          onClick={() => onNavigate('home')}
          className="flex h-12 items-center justify-center border border-foreground px-8 text-sm font-semibold uppercase tracking-[0.1em] hover:bg-foreground hover:text-background transition-colors"
        >
          Back to Home
        </button>
      </div>
    </div>
  )
}
