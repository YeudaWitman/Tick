// Pure logic: how Tick can be installed as an app in this browser.

/** Which instructions fit the browser. 'none' means that this browser cannot install web apps. */
export type InstallGuide = 'ios' | 'android' | 'macSafari' | 'firefoxWindows' | 'desktop' | 'none'

/** The number of steps in each guide. The texts are translations: `install.guides.<guide>.step1` and so on. */
export const INSTALL_STEPS: Record<Exclude<InstallGuide, 'none'>, number> = {
  ios: 3,
  android: 3,
  macSafari: 2,
  firefoxWindows: 2,
  desktop: 2,
}

export function installGuide({ userAgent, maxTouchPoints }: { userAgent: string; maxTouchPoints: number }): InstallGuide {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios'
  // An iPad introduces itself as a Mac, but no Mac has a touch screen.
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return 'ios'
  if (/Android/.test(userAgent)) return 'android'
  if (/Firefox\//.test(userAgent)) return /Windows/.test(userAgent) ? 'firefoxWindows' : 'none'
  if (/Chrome\//.test(userAgent)) return 'desktop' // Chrome, Edge, Opera and the like
  if (/Macintosh/.test(userAgent) && /Safari\//.test(userAgent)) return 'macSafari'
  return 'none'
}
