'use client'

import { Loader2 } from 'lucide-react'

export function PaymentProcessingView() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-32 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      <h1 className="mt-6 text-2xl font-black tracking-tight">Confirming your payment…</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This only takes a moment. Please don&apos;t close this page.
      </p>
    </div>
  )
}
