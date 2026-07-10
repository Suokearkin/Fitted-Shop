'use client'

import { Ban, ArrowRight } from 'lucide-react'
import type { ViewKey } from '@/lib/types'

export function PaymentCancelledView({ onNavigate }: { onNavigate: (view: ViewKey) => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Ban className="h-9 w-9" strokeWidth={2.5} />
      </div>
      <h1 className="mt-6 text-3xl font-black tracking-tight">Payment cancelled</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        You cancelled the payment on ABA PayWay. Nothing was charged, and your cart is still saved.
      </p>
      <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={() => onNavigate('checkout')}
          className="flex h-12 items-center justify-center gap-2 bg-foreground px-8 text-sm font-semibold uppercase tracking-[0.1em] text-background hover:bg-foreground/90 transition-colors"
        >
          Return to Checkout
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
