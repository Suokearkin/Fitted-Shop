'use client'

import * as React from 'react'
import { useSession } from 'next-auth/react'

// Pending action that should resume after a successful login/signup.
// Stored in localStorage so it survives a full page navigation if needed.
export interface PendingAction {
  type: 'wishlist' | 'checkout' | 'cart-buy-now'
  productId?: string
  // For checkout/buy-now: the product variant to add then proceed
  size?: string
  color?: string
  qty?: number
  message?: string
}

const KEY = 'fitted_pending_action'

function readPending(): PendingAction | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as PendingAction) : null
  } catch {
    return null
  }
}

function writePending(action: PendingAction | null) {
  try {
    if (action) localStorage.setItem(KEY, JSON.stringify(action))
    else localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

/**
 * Gate an action behind authentication.
 * - If the user is authenticated, run `action` immediately.
 * - If not, store `pending`, open the auth modal via the
 *   `fitted:open-auth` event, and resume after login.
 *
 * Returns helpers + the pending action (for display).
 */
export function useAuthGate() {
  const { data: session, status } = useSession()
  const [pending, setPending] = React.useState<PendingAction | null>(null)

  // Load pending on mount
  React.useEffect(() => {
    setPending(readPending())
  }, [])

  const gate = React.useCallback(
    (action: PendingAction, onAllowed: () => void) => {
      if (status === 'authenticated') {
        onAllowed()
        return
      }
      // Store and prompt
      writePending(action)
      setPending(action)
      window.dispatchEvent(
        new CustomEvent('fitted:open-auth', {
          detail: { mode: 'login', message: action.message },
        })
      )
    },
    [status]
  )

  const clear = React.useCallback(() => {
    writePending(null)
    setPending(null)
  }, [])

  return { pending, gate, clear, isAuthenticated: status === 'authenticated' }
}

/**
 * Hook to listen for the auth-open event with an optional inline message.
 * Use in the root layout/page to open the modal.
 */
export function useAuthOpenListener(onOpen: (mode: 'login' | 'signup', message?: string) => void) {
  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as
        | { mode?: 'login' | 'signup'; message?: string }
        | undefined
      onOpen(detail?.mode || 'login', detail?.message)
    }
    window.addEventListener('fitted:open-auth', handler as EventListener)
    return () => window.removeEventListener('fitted:open-auth', handler as EventListener)
  }, [onOpen])
}
