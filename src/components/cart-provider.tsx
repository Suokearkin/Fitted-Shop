'use client'

import * as React from 'react'

interface CartContextValue {
  count: number
  items: CartLine[]
  refresh: () => Promise<void>
  add: (productId: string, size: string, qty?: number) => Promise<{ merged: boolean }>
  update: (id: string, qty: number) => Promise<void>
  remove: (id: string) => Promise<void>
  clear: () => Promise<void>
  loading: boolean
}

export interface CartLine {
  id: string
  size: string
  qty: number
  product: {
    id: string
    name: string
    slug: string
    price: number
    images: string[]
    sizes: string[]
    category: string
  }
}

const CartContext = React.createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartLine[]>([])
  const [loading, setLoading] = React.useState(false)

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { credentials: 'include' })
      if (!res.ok) return
      const data = await res.json()
      setItems(data.items || [])
    } catch {
      /* ignore */
    }
  }, [])

  const add = React.useCallback(
    async (productId: string, size: string, qty = 1): Promise<{ merged: boolean }> => {
      setLoading(true)
      try {
        // Detect merge: check if an identical variant already exists
        const existing = items.find(
          (i) => i.product.id === productId && i.size === size
        )
        const res = await fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ productId, size, qty }),
        })
        if (!res.ok) throw new Error('Failed to add to cart')
        await refresh()
        return { merged: !!existing }
      } finally {
        setLoading(false)
      }
    },
    [refresh, items]
  )

  const update = React.useCallback(
    async (id: string, qty: number) => {
      setLoading(true)
      try {
        const res = await fetch('/api/cart', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ id, qty }),
        })
        if (!res.ok) throw new Error('Failed to update cart')
        await refresh()
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  const remove = React.useCallback(
    async (id: string) => {
      setLoading(true)
      try {
        const res = await fetch(`/api/cart?id=${id}`, {
          method: 'DELETE',
          credentials: 'include',
        })
        if (!res.ok) throw new Error('Failed to remove item')
        await refresh()
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  const clear = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cart', { method: 'DELETE', credentials: 'include' })
      if (!res.ok) throw new Error('Failed to clear cart')
      await refresh()
    } finally {
      setLoading(false)
    }
  }, [refresh])

  React.useEffect(() => {
    refresh()
  }, [refresh])

  // Listen for auth changes to re-fetch cart (after login/signup)
  React.useEffect(() => {
    const handler = () => refresh()
    window.addEventListener('fitted:auth-changed', handler)
    return () => window.removeEventListener('fitted:auth-changed', handler)
  }, [refresh])

  const count = items.reduce((sum, i) => sum + i.qty, 0)

  const value: CartContextValue = {
    count,
    items,
    refresh,
    add,
    update,
    remove,
    clear,
    loading,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = React.useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
