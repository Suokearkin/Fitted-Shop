'use client'

import * as React from 'react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'

interface WishlistContextValue {
  ids: string[]
  count: number
  /** Toggle a product. Auth-gated: if not logged in, opens auth modal and resumes after login. */
  toggle: (productId: string) => Promise<'added' | 'removed' | 'gated' | 'error'>
  /** Same as toggle but without re-triggering the auth gate (used for resume after login). */
  toggleAuthenticated: (productId: string) => Promise<'added' | 'removed' | 'error'>
  has: (productId: string) => boolean
  refresh: () => Promise<void>
  loading: boolean
}

const WishlistContext = React.createContext<WishlistContextValue | null>(null)

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession()
  const [ids, setIds] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(false)
  const statusRef = React.useRef(status)
  statusRef.current = status

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch('/api/wishlist', { credentials: 'include' })
      if (!res.ok) return
      const data = await res.json()
      setIds((data.items || []).map((i: { product: { id: string } }) => i.product.id))
    } catch {
      /* ignore */
    }
  }, [])

  const toggleAuthenticated = React.useCallback(
    async (productId: string): Promise<'added' | 'removed' | 'error'> => {
      setLoading(true)
      try {
        const res = await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ productId }),
        })
        if (res.ok) {
          const data = await res.json()
          const action = data.action as 'added' | 'removed'
          setIds((prev) =>
            action === 'added' ? [...prev, productId] : prev.filter((id) => id !== productId)
          )
          return action
        }
        return 'error'
      } catch {
        return 'error'
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const toggle = React.useCallback(
    async (productId: string): Promise<'added' | 'removed' | 'gated' | 'error'> => {
      if (statusRef.current !== 'authenticated') {
        // Gate behind auth — store pending + open modal
        try {
          localStorage.setItem(
            'fitted_pending_action',
            JSON.stringify({
              type: 'wishlist',
              productId,
              message: 'Please sign in or create an account to save your favorite products.',
            })
          )
        } catch {
          /* ignore */
        }
        window.dispatchEvent(
          new CustomEvent('fitted:open-auth', {
            detail: {
              mode: 'login',
              message: 'Please sign in or create an account to save your favorite products.',
            },
          })
        )
        return 'gated'
      }
      return toggleAuthenticated(productId)
    },
    [toggleAuthenticated]
  )

  React.useEffect(() => {
    refresh()
  }, [refresh])

  // Listen for auth-success to resume a pending wishlist action
  React.useEffect(() => {
    const handler = async () => {
      try {
        const raw = localStorage.getItem('fitted_pending_action')
        if (!raw) return
        const pending = JSON.parse(raw) as { type: string; productId?: string }
        if (pending.type === 'wishlist' && pending.productId) {
          localStorage.removeItem('fitted_pending_action')
          const result = await toggleAuthenticated(pending.productId)
          if (result === 'added') toast.success('Saved to Wishlist')
        }
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('fitted:auth-success', handler)
    return () => window.removeEventListener('fitted:auth-success', handler)
  }, [toggleAuthenticated])

  const value: WishlistContextValue = {
    ids,
    count: ids.length,
    toggle,
    toggleAuthenticated,
    has: (id) => ids.includes(id),
    refresh,
    loading,
  }

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const ctx = React.useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider')
  return ctx
}
