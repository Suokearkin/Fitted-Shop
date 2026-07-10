'use client'

import * as React from 'react'
import { signOut } from 'next-auth/react'
import { toast } from 'sonner'
import type { ViewKey } from '@/lib/types'

/**
 * Single shared sign-out flow — every logout button in the app should use this.
 * Waits for signOut() to actually resolve before refreshing cart/wishlist state
 * and navigating, so the two never race.
 */
export function useLogout(onNavigate: (view: ViewKey) => void) {
  const [loggingOut, setLoggingOut] = React.useState(false)

  const logout = React.useCallback(async () => {
    setLoggingOut(true)
    try {
      await signOut({ redirect: false })
      toast.success('Signed out')
      window.dispatchEvent(new CustomEvent('fitted:auth-changed'))
      onNavigate('home')
    } finally {
      setLoggingOut(false)
    }
  }, [onNavigate])

  return { logout, loggingOut }
}
