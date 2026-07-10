// Server-side cart session helper
import { cookies } from 'next/headers'

export const CART_COOKIE = 'fitted_cart'

export async function getCartSessionId(): Promise<string> {
  const store = await cookies()
  const existing = store.get(CART_COOKIE)?.value
  if (existing) return existing
  // Generated client-side fallback (for API routes we just read cookie)
  return existing || ''
}
