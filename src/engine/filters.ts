import type { Item } from '../types/domain'
import type { EmptyReason, EngineContext, FilterName, Pieces } from './types'
import { IDEAL_WARMTH, LAYER, MAX_WARMTH_GAP, QUIET_PATTERNS, SEASONS_BY_TEMP } from './weights'

// Pure engine code: no React, Dexie, fetch or Date.now (CLAUDE.md). Time and data come in as parameters.

const firstRow = <T extends { min: number }>(rows: readonly T[], t: number) => rows.find((r) => t >= r.min)!

export const idealWarmth = (feelsLike: number) => firstRow(IDEAL_WARMTH, feelsLike).warmth

type MainSlot = 'top' | 'bottom' | 'onepiece' | 'shoes'
type Role = MainSlot | 'layer'

/** What an item can be in an outfit: its slot, and a zip hoodie (slot layer) also a top. Outerwear and accessories: nothing. */
export function rolesOf(item: Item): Role[] {
  if (item.slot === 'layer') return LAYER.alsoTop.includes(item.category) ? ['layer', 'top'] : ['layer']
  return item.slot === 'outerwear' || item.slot === 'accessory' ? [] : [item.slot]
}

/** Whether `layer` may go over the top or dress of these clothes: never the same piece; thin tops only unless she chose the layer herself. */
const canLayer = (c: Pieces, layer: Item, chosen: boolean) =>
  c.onepiece ? true : !!c.top && c.top.id !== layer.id && (chosen || !LAYER.notOver.includes(c.top.category))

/**
 * The first hard filter an active item fails in a role, or undefined if it may be worn.
 * `lenientShoes`: shoes skip the occasion and cold rules (used only when no pair would be left otherwise).
 * Tops and layers skip the cold side (a coat goes over them); layers need known weather below LAYER.belowTemp unless `chosenLayer`.
 */
function failedFilter(item: Item, role: Role, ctx: EngineContext, lenientShoes = false, chosenLayer = false): FilterName | undefined {
  const shoes = lenientShoes && role === 'shoes'
  if (!shoes && ctx.occasion && item.occasions.length && !item.occasions.includes(ctx.occasion)) return 'occasion'
  const w = ctx.weather
  if (role === 'layer' && !chosenLayer && (!w || w.feelsLike >= LAYER.belowTemp)) return 'weather'
  if (!w) return undefined
  const gap = item.warmth - idealWarmth(w.feelsLike)
  if (gap >= MAX_WARMTH_GAP || (role !== 'top' && role !== 'layer' && !shoes && -gap >= MAX_WARMTH_GAP)) return 'weather'
  if (item.seasons.length && !item.seasons.some((s) => firstRow(SEASONS_BY_TEMP, w.feelsLike).seasons.includes(s))) return 'weather'
  if (w.rain && role === 'shoes' && item.weatherSensitive) return 'rain'
  return undefined
}

const isLoud = (item: Item | undefined) => !!item && !QUIET_PATTERNS.includes(item.pattern)

/**
 * All outfits that pass the hard filters (SPEC 6.2), or why there are none.
 * `chosenLayer`: she locked a layer herself in "Kombinieren": any temperature, over any top.
 */
export function buildCandidates(items: Item[], ctx: EngineContext, chosenLayer = false): { outfits: Pieces[]; empty?: EmptyReason } {
  const active = items.filter((i) => i.status === 'active')
  const pool = { top: [], bottom: [], onepiece: [], shoes: [] } as Record<MainSlot, Item[]>
  const removed = { top: {}, bottom: {}, onepiece: {}, shoes: {} } as Record<MainSlot, Partial<Record<FilterName, number>>>
  const inWardrobe = { top: 0, bottom: 0, onepiece: 0, shoes: 0 } as Record<MainSlot, number>
  const layers: Item[] = []
  for (const item of active)
    for (const role of rolesOf(item)) {
      if (role === 'layer') {
        if (!failedFilter(item, role, ctx, false, chosenLayer)) layers.push(item)
        continue
      }
      inWardrobe[role]++
      const failed = failedFilter(item, role, ctx)
      if (failed) removed[role][failed] = (removed[role][failed] ?? 0) + 1
      else pool[role].push(item)
    }
  // one missing occasion tag or sneakers in winter must not empty the whole stack: then shoes are only graded
  if (inWardrobe.shoes && !pool.shoes.length) {
    pool.shoes = active.filter((i) => i.slot === 'shoes' && !failedFilter(i, 'shoes', ctx, true))
  }

  const shoes: (Item | undefined)[] = inWardrobe.shoes ? pool.shoes : [undefined]
  const clothes: Pieces[] = [
    ...pool.top.flatMap((top) => pool.bottom.map((bottom) => ({ top, bottom }))),
    ...pool.onepiece.map((onepiece) => ({ onepiece })),
  ]
  // every outfit once without a layer and once per fitting layer; scoreAll keeps only the best variant
  const outfits = clothes
    .flatMap((c) => [c, ...layers.filter((l) => canLayer(c, l, chosenLayer)).map((layer) => ({ ...c, layer }))])
    .filter((c) => [c.top, c.bottom, c.onepiece, c.layer].filter(isLoud).length <= 1)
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
