/**
 * The water surface as a clip-path polygon, for any percentage and height. With a clip-path the same text can
 * be drawn twice: dark above the water and white inside it.
 */
export const waterClip = (pct: number): string => {
  const level = 100 - pct
  const amplitude = pct === 0 || pct === 100 ? 0 : 10
  const offset = pct === 0 ? 2 : pct === 100 ? -2 : 0
  const steps = 24
  const surface = Array.from({ length: steps + 1 }, (_, i) => {
    const wave = Math.sin((i / steps) * Math.PI * 4) * amplitude
    return `${(i * 100) / steps}% calc(${level + offset}% + ${wave.toFixed(1)}px)`
  })
  return `polygon(${surface.join(', ')}, 100% 110%, 0% 110%)`
}
