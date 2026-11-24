import type { Id, Item } from '../types/domain'
import { IDEAL_WARMTH, MAX_WARMTH_GAP, QUIET_PATTERNS, SEASONS_BY_TEMP } from './weights'

// Pure engine code: no React, Dexie, fetch or Date.now (CLAUDE.md). Time and data come in as parameters.

export interface Weather {
  /** felt temperature in °C for the coming hours */
  feelsLike: number
  rain: boolean
}

export interface EngineContext {
  now: number
  occasion?: Id
  /** missing → no temperature or rain rules (offline, no place yet) */
  weather?: Weather
  /** settings threshold "lange nicht getragen" in days */
  longUnwornDays: number
}

/** An outfit as the engine sees it. Outerwear, layers and accessories are not part of it (SPEC 6.2). */
export interface Pieces {
  top?: Item
  bottom?: Item
  onepiece?: Item
  shoes?: Item
}

export type FilterName = 'none' | 'occasion' | 'weather' | 'rain' | 'pattern'
/** Why no outfit came out: the first needed slot that ran dry and the filter that emptied it ('none': nothing in the wardrobe). */
export interface EmptyReason {
  slot: 'top' | 'bottom' | 'onepiece' | 'shoes' | 'outfit'
  filter: FilterName
}

const firstRow = <T extends { min: number }>(rows: readonly T[], t: number) => rows.find((r) => t >= r.min)!

export const idealWarmth = (feelsLike: number) => firstRow(IDEAL_WARMTH, feelsLike).warmth

/** The first hard filter an active item fails, or undefined if it may be worn. */
function failedFilter(item: Item, ctx: EngineContext): FilterName | undefined {
  if (ctx.occasion && item.occasions.length && !item.occasions.includes(ctx.occasion)) return 'occasion'
  const w = ctx.weather
  if (!w) return undefined
  const gap = item.warmth - idealWarmth(w.feelsLike)
  if (gap >= MAX_WARMTH_GAP || (item.slot !== 'top' && -gap >= MAX_WARMTH_GAP)) return 'weather'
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
