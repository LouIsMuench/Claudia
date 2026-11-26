import { colorFamily } from '../lib/colors'
import type { Item } from '../types/domain'
import { isNeutral } from './color'
import type { EngineContext, Pieces } from './types'
import { BELT } from './weights'

export const isBelt = (i: Item) => i.category === 'guertel'

/** 2: same colour family as the shoes, 1: neutral, 0: does not go. */
function colorRank(belt: Item, shoes: Item | undefined): number {
  const hex = belt.colors[0]?.hex
  const shoeHex = shoes?.colors[0]?.hex
  if (!hex) return 0
  if (shoeHex && colorFamily(hex) === colorFamily(shoeHex)) return 2
  return isNeutral(hex) ? 1 : 0
}

/**
 * The belt that fits these clothes best, or none (SPEC 6.2). Not a score factor: it is picked after scoring.
 * Only when the bottom has belt loops; colour like the shoes or neutral, formality close to the bottom, learned taste breaks ties.
 */
export function pickBelt(p: Pieces, belts: Item[], ctx: Pick<EngineContext, 'occasion' | 'prefs'>): Item | undefined {
  const bottom = p.bottom
  if (!bottom?.beltLoops) return undefined
  const gap = (b: Item) => Math.abs(b.formality - bottom.formality)
  const pref = (b: Item) => ctx.prefs?.items[b.id] ?? 0
  return belts
    .filter(
      (b) =>
        b.status === 'active' &&
        isBelt(b) &&
        !(ctx.occasion && b.occasions.length && !b.occasions.includes(ctx.occasion)) &&
        gap(b) <= BELT.maxFormalityGap &&
        colorRank(b, p.shoes) > 0,
    )
    .sort((a, b) => colorRank(b, p.shoes) - colorRank(a, p.shoes) || gap(a) - gap(b) || pref(b) - pref(a) || a.id.localeCompare(b.id))[0]
}
