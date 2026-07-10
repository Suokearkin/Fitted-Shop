'use client'

import * as React from 'react'

// Tracks recently viewed product IDs and provides them.
// Also POSTs views to the backend (best-effort).
const KEY = 'fitted_recently_viewed'

export function useRecentlyViewed() {
  const [ids, setIds] = React.useState<string[]>([])
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setIds(JSON.parse(raw))
    } catch {
      /* ignore */
    }
    setReady(true)
  }, [])

  const addView = React.useCallback((productId: string) => {
    setIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8)
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
    // Best-effort backend sync
    fetch('/api/recently-viewed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ productId }),
    }).catch(() => {})
  }, [])

  return { ids, addView, ready }
}

