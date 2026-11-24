import type { Item } from '../types/domain'
import type { EmptyReason, EngineContext, FilterName, Pieces } from './types'
import { IDEAL_WARMTH, MAX_WARMTH_GAP, QUIET_PATTERNS, SEASONS_BY_TEMP } from './weights'

// Pure engine code: no React, Dexie, fetch or Date.now (CLAUDE.md). Time and data come in as parameters.

const firstRow = <T extends { min: number }>(rows: readonly T[], t: number) => rows.find((r) => t >= r.min)!

export const idealWarmth = (feelsLike: number) => firstRow(IDEAL_WARMTH, feelsLike).warmth

/** The first hard filter an active item fails, or undefined if it may be worn. */
/** `lenientShoes`: shoes skip the occasion and cold rules (used only when no pair would be left otherwise). */
function failedFilter(item: Item, ctx: EngineContext, lenientShoes = false): FilterName | undefined {
  const shoes = lenientShoes && item.slot === 'shoes'
  if (!shoes && ctx.occasion && item.occasions.length && !item.occasions.includes(ctx.occasion)) return 'occasion'
  const w = ctx.weather
  if (!w) return undefined
  const gap = item.warmth - idealWarmth(w.feelsLike)
  if (gap >= MAX_WARMTH_GAP || (item.slot !== 'top' && !shoes && -gap >= MAX_WARMTH_GAP)) return 'weather'
  if (item.seasons.length && !item.seasons.some((s) => firstRow(SEASONS_BY_TEMP, w.feelsLike).seasons.includes(s))) return 'weather'
  if (w.rain && item.slot === 'shoes' && item.weatherSensitive) return 'rain'
  return undefined
}

const isLoud = (item: Item | undefined) => !!item && !QUIET_PATTERNS.includes(item.pattern)

type MainSlot = 'top' | 'bottom' | 'onepiece' | 'shoes'

/** All outfits that pass the hard filters (SPEC 6.2), or why there are none. */
export function buildCandidates(items: Item[], ctx: EngineContext): { outfits: Pieces[]; empty?: EmptyReason } {
  const active = items.filter((i) => i.status === 'active')
  const pool = { top: [], bottom: [], onepiece: [], shoes: [] } as Record<MainSlot, Item[]>
  const removed = { top: {}, bottom: {}, onepiece: {}, shoes: {} } as Record<MainSlot, Partial<Record<FilterName, number>>>
  const inWardrobe = { top: 0, bottom: 0, onepiece: 0, shoes: 0 } as Record<MainSlot, number>
  for (const item of active) {
    if (!(item.slot in pool)) continue
    const slot = item.slot as MainSlot
    inWardrobe[slot]++
    const failed = failedFilter(item, ctx)
    if (failed) removed[slot][failed] = (removed[slot][failed] ?? 0) + 1
    else pool[slot].push(item)
  }
  // one missing occasion tag or sneakers in winter must not empty the whole stack: then shoes are only graded
  if (inWardrobe.shoes && !pool.shoes.length) {
    pool.shoes = active.filter((i) => i.slot === 'shoes' && !failedFilter(i, ctx, true))
  }

  const shoes: (Item | undefined)[] = inWardrobe.shoes ? pool.shoes : [undefined]
  const clothes: Pieces[] = [
    ...pool.top.flatMap((top) => pool.bottom.map((bottom) => ({ top, bottom }))),
    ...pool.onepiece.map((onepiece) => ({ onepiece })),
  ]
  const outfits = clothes
    .filter((c) => [c.top, c.bottom, c.onepiece].filter(isLoud).length <= 1)
    .flatMap((c) => shoes.map((s) => (s ? { ...c, shoes: s } : c)))
  if (outfits.length) return { outfits }

  const why = (slot: MainSlot): EmptyReason => {
    const counts = Object.entries(removed[slot]) as [FilterName, number][]
    const top = counts.sort((a, b) => b[1] - a[1])[0]
    return { slot, filter: top ? top[0] : 'none' }
  }
  const hasClothes = (pool.top.length && pool.bottom.length) || pool.onepiece.length
  if (!hasClothes) {
    // a wardrobe of only dresses reports the dresses; otherwise the separates
    if (inWardrobe.onepiece && !inWardrobe.top && !inWardrobe.bottom) return { outfits, empty: why('onepiece') }
    return { outfits, empty: why(pool.top.length ? 'bottom' : 'top') }
  }
  if (inWardrobe.shoes && !pool.shoes.length) return { outfits, empty: why('shoes') }
  return { outfits, empty: { slot: 'outfit', filter: 'pattern' } }
}
