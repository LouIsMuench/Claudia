import { STYLE_LABELS } from '../lib/labels'
import type { Id, Item } from '../types/domain'
import { idealWarmth } from './filters'
import type { FactorResult, Pieces, Weather } from './types'
import { FORMALITY, LAYER, OCCASION_FORMALITY, SHOES, WARMTH } from './weights'

/** All clothes incl. the layer: they count for formality, patterns, colours, style, history and taste. */
export const clothesOf = (p: Pieces): Item[] => [p.top, p.bottom, p.onepiece, p.layer].filter((i): i is Item => !!i)
export const piecesOf = (p: Pieces): Item[] => [...clothesOf(p), ...(p.shoes ? [p.shoes] : [])]
const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length
/** 1 for no gap, 0 for the largest possible gap on the 1–5 scale. */
const closeness = (a: number, b: number) => Math.max(0, 1 - Math.abs(a - b) / 4)

/** Factor 2: clothes at most one level apart and close to the occasion's target level. */
export function formality(p: Pieces, occasion?: Id): FactorResult {
  const levels = clothesOf(p).map((i) => i.formality)
  const spread = Math.max(...levels) - Math.min(...levels)
  const spreadScore = FORMALITY.spreadScore[Math.min(spread, FORMALITY.spreadScore.length - 1)]!
  const target = occasion ? OCCASION_FORMALITY[occasion] : undefined
  if (target === undefined) return { score: spreadScore }
  const mean = avg(levels)
  const score = (1 - FORMALITY.occasionShare) * spreadScore + FORMALITY.occasionShare * closeness(mean, target)
  return spread <= 1 && Math.abs(mean - target) <= FORMALITY.reasonMaxGap ? { score, reason: 'passt zum Anlass' } : { score }
}

/** Factor 3: shoes as formal as the clothes (and the occasion) and as warm as the weather asks. Colour is in factor 1. */
export function shoesFit(p: Pieces, occasion?: Id, weather?: Weather): FactorResult {
  if (!p.shoes) return { score: 1 }
  const targets = [avg(clothesOf(p).map((i) => i.formality))]
  const occasionTarget = occasion ? OCCASION_FORMALITY[occasion] : undefined
  if (occasionTarget !== undefined) targets.push(occasionTarget)
  const formalityFit = closeness(p.shoes.formality, avg(targets))
  if (!weather) return { score: formalityFit }
  const warmthFit = closeness(p.shoes.warmth, idealWarmth(weather.feelsLike))
  return { score: (1 - SHOES.warmthShare) * formalityFit + SHOES.warmthShare * warmthFit }
}

/** Warmth per body zone: top (or dress) and layer together count as one warmer upper body. */
function zoneWarmths(p: Pieces): number[] {
  const upper = p.top ?? p.onepiece
  return piecesOf(p).filter((i) => i !== p.layer).map((i) => (i === upper && p.layer ? Math.min(5, Math.max(i.warmth, p.layer.warmth) + LAYER.warmthBonus) : i.warmth))
}

/** Factor 4: average warmth of all pieces (top + layer as one) against the ideal for the felt temperature. */
export function warmthFit(p: Pieces, weather?: Weather): FactorResult {
  if (!weather) return { score: WARMTH.noWeather }
  const score = closeness(avg(zoneWarmths(p)), idealWarmth(weather.feelsLike))
  return score >= WARMTH.reasonMinScore ? { score, reason: `passt zu ${Math.round(weather.feelsLike)} °C` } : { score }
}

/** Factor 5: mean pairwise overlap (Jaccard) of the styles; names a style all pieces share. */
export function styleCoherence(p: Pieces): FactorResult {
  const sets = piecesOf(p)
    .map((i) => i.styles)
    .filter((s) => s.length)
  if (sets.length < 2) return { score: 1 }
  const overlaps: number[] = []
  for (let i = 0; i < sets.length; i++)
    for (let j = i + 1; j < sets.length; j++) {
      const a = sets[i]!
      const b = sets[j]!
      const shared = a.filter((s) => b.includes(s)).length
      overlaps.push(shared / new Set([...a, ...b]).size)
    }
  const common = sets[0]!.find((s) => sets.every((set) => set.includes(s)))
  const score = avg(overlaps)
  return common ? { score, reason: `durchgehend ${STYLE_LABELS[common].toLowerCase()}` } : { score }
}
