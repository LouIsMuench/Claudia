import { CATEGORY_LABELS } from '../lib/labels'
import type { Id, Item } from '../types/domain'
import { piecesOf } from './factors'
import type { EngineContext, FactorResult, Pieces } from './types'
import { CASUAL_STYLES, HISTORY, HOODIE_CATEGORIES, HOODIE_OCCASIONS } from './weights'

const DAY = 86_400_000

/** "Long not worn": last worn (or, if never worn, added) more than `days` ago. Shared with the catalog filter. */
export const isLongNotWorn = (item: Item, now: number, days: number) => now - (item.lastWornAt ?? item.createdAt) > days * DAY

export const isHoodie = (item: Item | undefined) => !!item && HOODIE_CATEGORIES.includes(item.category)

function itemValue(item: Item, ctx: Pick<EngineContext, 'now' | 'longUnwornDays'>): number {
  if (isLongNotWorn(item, ctx.now, ctx.longUnwornDays)) return HISTORY.longUnworn
  const recent = item.lastWornAt !== undefined && ctx.now - item.lastWornAt < HISTORY.recentDays * DAY
  if (!recent) return HISTORY.normal
  const malus = HISTORY.normal - HISTORY.recent
  return HISTORY.normal - malus * (isHoodie(item) ? HISTORY.hoodieRecentShare : 1)
}

/** Factor 6: bonus for long-unworn pieces, malus for pieces worn in the last days (weaker for hoodies). */
export function history(p: Pieces, ctx: Pick<EngineContext, 'now' | 'longUnwornDays'>): FactorResult {
  const pieces = piecesOf(p)
  const score = pieces.reduce((s, i) => s + itemValue(i, ctx), 0) / pieces.length
  const forgotten = pieces.find((i) => isLongNotWorn(i, ctx.now, ctx.longUnwornDays))
  return forgotten ? { score, reason: `${CATEGORY_LABELS[forgotten.category]} lange nicht getragen` } : { score }
}

/** Hoodie outfits should come up regularly: bonus on everyday, cosy and (with a casual bottom) uni/work days. */
export function hoodieBonus(p: Pieces, occasion?: Id): FactorResult {
  if (!isHoodie(p.top)) return { score: 0 }
  const casualBottom = !!p.bottom?.styles.some((s) => CASUAL_STYLES.includes(s))
  const fits = !occasion || HOODIE_OCCASIONS.includes(occasion) || (occasion === 'uni-arbeit' && casualBottom)
  return fits ? { score: 1, reason: 'gemütlicher Hoodie-Tag' } : { score: 0 }
}
