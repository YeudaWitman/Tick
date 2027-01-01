import { useLayoutEffect } from 'react'

/** The CSS color variables that a screen can have at its top edge. */
export type TopColor = 'bg' | 'water-empty' | 'water' | 'cart'

/**
 * Gives the phone's top bar (clock and battery) the color at the top of the screen. Every screen that starts with
 * another color than the one before it renders this once.
 *  - Android and older iPhones read the `theme-color` meta tag;
 *  - Safari 26 and later ignores that tag and takes the color of a fixed element at the top edge: the strip.
 */
export const TopBarColor = ({ color }: { color: TopColor }) => {
  useLayoutEffect(() => {
    const apply = () => {
      const value = getComputedStyle(document.documentElement).getPropertyValue(`--${color}`).trim()
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute('content', value)
    }
    apply()
    const dark = matchMedia('(prefers-color-scheme: dark)')
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [color])

  // The key makes a new element for a new color, because Safari does not look at the same element twice.
  return <div key={color} className="top-strip" style={{ backgroundColor: `var(--${color})` }} aria-hidden="true" />
}
