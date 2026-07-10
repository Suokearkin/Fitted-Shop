import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import type { Analytics } from 'firebase/analytics'

// Cloud Storage is intentionally not used — it requires the Blaze (billing) plan.
// File/image uploads (e.g. admin product images) go through Cloudinary instead.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

/** True once real project values (not the .env.example placeholders) are configured. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && !firebaseConfig.apiKey.startsWith('REPLACE_')
)

let app: FirebaseApp | undefined

export function getFirebaseApp(): FirebaseApp | undefined {
  if (!isFirebaseConfigured) return undefined
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
  }
  return app
}

/** Analytics only works in the browser and only once the SDK confirms support. */
export async function getFirebaseAnalytics(): Promise<Analytics | undefined> {
  if (typeof window === 'undefined') return undefined
  const firebaseApp = getFirebaseApp()
  if (!firebaseApp) return undefined
  const { isSupported, getAnalytics } = await import('firebase/analytics')
  if (!(await isSupported())) return undefined
  return getAnalytics(firebaseApp)
}
