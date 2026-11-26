import { colorFamily, hexToHsl } from '../lib/colors'
import type { FactorResult, Pieces } from './types'
import { COLOR } from './weights'

export function isNeutral(hex: string): boolean {
  const family = colorFamily(hex)
  if (family === 'schwarz' || family === 'weiss' || family === 'grau' || family === 'beige') return true
  if (family !== 'blau') return false
  const { s, l } = hexToHsl(hex)
  return l < COLOR.navyMaxLightness || s < COLOR.denimMaxSaturation
}

const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** Factor 1: main colours of clothes (incl. the layer) and shoes. Neutrals go with everything; accents must be analogous or complementary. */
export function colorHarmony(p: Pieces): FactorResult {
  const accents = [p.top, p.bottom, p.onepiece, p.layer, p.shoes]
    .map((i) => i?.colors[0]?.hex)
    .filter((h): h is string => !!h && !isNeutral(h))
    .map((h) => hexToHsl(h).h)
  if (accents.length === 0) return { score: COLOR.allNeutral }
  if (accents.length === 1) return { score: COLOR.oneAccent, reason: 'Neutral + Akzentfarbe' }
  let worst: FactorResult = { score: 1, reason: 'Farben harmonieren' }
  for (let i = 0; i < accents.length; i++)
    for (let j = i + 1; j < accents.length; j++) {
      const d = hueDistance(accents[i]!, accents[j]!)
      const pair: FactorResult =
        d <= COLOR.analogMaxDeg
          ? { score: COLOR.analog, reason: 'Farben harmonieren' }
          : d >= COLOR.complementaryMinDeg
            ? { score: COLOR.complementary, reason: 'Komplementärfarben' }
            : { score: COLOR.clash }
      if (pair.score < worst.score) worst = pair
    }
  return worst
}
