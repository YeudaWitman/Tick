// Firebase web config comes from environment variables (see .env.example).
// These values are not secrets: Firebase client keys are meant to be public. Access is protected
// by the security rules in firestore.rules, not by hiding the config.

const env = import.meta.env

/** When true, the app talks to the local Firebase emulators and needs no real project. */
export const useEmulators: boolean = env.VITE_USE_EMULATORS === 'true'

const realConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
}

/**
 * Public reCAPTCHA Enterprise key for App Check, which proves to Firebase that requests come from this app.
 * Without a key (and with the emulators) App Check stays off.
 */
export const recaptchaKey: string | undefined = useEmulators ? undefined : (env.VITE_RECAPTCHA_KEY as string | undefined) || undefined

const emulatorConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'localhost',
  projectId: 'demo-family-tasks',
  appId: 'demo-app-id',
}

export const firebaseConfig = useEmulators ? emulatorConfig : realConfig

/** False when no Firebase project is configured: the app then works locally, on this device only. */
export const isFirebaseConfigured: boolean =
  useEmulators || Boolean(realConfig.apiKey && realConfig.projectId && realConfig.appId)
