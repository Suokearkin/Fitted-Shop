'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { getFirebaseAnalytics, isFirebaseConfigured } from '@/lib/firebase'

export function FirebaseAnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  React.useEffect(() => {
    if (!isFirebaseConfigured) return
    let cancelled = false
    getFirebaseAnalytics().then(async (analytics) => {
      if (cancelled || !analytics) return
      const { logEvent } = await import('firebase/analytics')
      logEvent(analytics, 'page_view', { page_path: pathname })
    })
    return () => {
      cancelled = true
    }
  }, [pathname])

  return children
}
