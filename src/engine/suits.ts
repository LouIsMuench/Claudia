import { hexToLab } from '../lib/colors'
import type { ColorType } from '../types/domain'
import type { FactorResult, Pieces } from './types'
import { PALETTES, SUITS } from './weights'

const distance = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!)
const paletteLab = Object.fromEntries(Object.entries(PALETTES).map(([t, hexes]) => [t, hexes.map(hexToLab)])) as Record<ColorType, [number, number, number][]>

/** How close a colour is to her palette: 1 on a palette colour, 0 from SUITS.maxDeltaE away. */
const fit = (hex: string, type: ColorType) => {
  const lab = hexToLab(hex)
  const nearest = Math.min(...paletteLab[type].map((p) => distance(lab, p)))
  return Math.max(0, 1 - nearest / SUITS.maxDeltaE)
}

/** Factor "steht dir": main colours of the pieces near the face (top, dress, layer), not trousers or shoes. */
export function suits(p: Pieces, profile: { colorType: ColorType }): FactorResult {
  const hexes = [p.top, p.onepiece, p.layer].flatMap((i) => (i?.colors[0] ? [i.colors[0].hex] : []))
  if (!hexes.length) return { score: 1 }
  const score = hexes.reduce((s, h) => s + fit(h, profile.colorType), 0) / hexes.length
  return score >= SUITS.reasonMinScore ? { score, reason: 'steht deinem Farbtyp' } : { score }
}
