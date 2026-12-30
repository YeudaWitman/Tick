/**
 * Where people can write to about Tick. It comes from the build settings, so it is not in the repository, but anyone
 * using the app can see it. Without it the contact links are hidden.
 */
export const SUPPORT_EMAIL: string = (import.meta.env.VITE_SUPPORT_EMAIL ?? '').trim()
