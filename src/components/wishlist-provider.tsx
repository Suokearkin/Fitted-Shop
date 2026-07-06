'use client'

import * as React from 'react'

interface WishlistContextValue {
  ids: string[]
  count: number
  toggle: (productId: string) => Promise<void>
  has: (productId: string) => boolean
  refresh: () => Promise<void>
  loading: boolean
}

const WishlistContext = React.createContext<WishlistContextValue | null>(null)

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(false)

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

  const toggle = React.useCallback(async (productId: string) => {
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
        setIds((prev) =>
          data.action === 'added' ? [...prev, productId] : prev.filter((id) => id !== productId)
        )
      }
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    refresh()
  }, [refresh])

  const value: WishlistContextValue = {
    ids,
    count: ids.length,
    toggle,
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
