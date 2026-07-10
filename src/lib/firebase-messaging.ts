import { getFirebaseApp, isFirebaseConfigured } from '@/lib/firebase'

/**
 * Requests notification permission and returns an FCM registration token,
 * or null if Firebase isn't configured, the browser doesn't support it,
 * or the user denies permission.
 */
export async function requestFcmToken(): Promise<string | null> {
  if (typeof window === 'undefined' || !isFirebaseConfigured) return null
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
  if (!vapidKey) return null

  const firebaseApp = getFirebaseApp()
  if (!firebaseApp) return null

  const { getMessaging, getToken, isSupported } = await import('firebase/messaging')
  if (!(await isSupported())) return null

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return null

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
  const messaging = getMessaging(firebaseApp)
  return getToken(messaging, { vapidKey, serviceWorkerRegistration: registration })
}

/** Subscribes to foreground push messages while the app is open in a tab. */
export async function onForegroundMessage(callback: (payload: unknown) => void) {
  if (typeof window === 'undefined' || !isFirebaseConfigured) return
  const firebaseApp = getFirebaseApp()
  if (!firebaseApp) return

  const { getMessaging, onMessage, isSupported } = await import('firebase/messaging')
  if (!(await isSupported())) return

  const messaging = getMessaging(firebaseApp)
  onMessage(messaging, callback)
}
