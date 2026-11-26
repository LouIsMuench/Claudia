import { jacketHint } from '../../engine/recommend'
import { outfitItemIds } from '../../engine/reserve'
import type { Weather } from '../../engine/types'
import { SLOTS, type Item, type OutfitItems, type Slot } from '../../types/domain'

/** Packing list (Phase 7.9): every planned piece once, grouped by kind, plus the jacket for the coldest and wettest day. */
export function packingList(outfits: OutfitItems[], items: Item[], weather: Weather[] = []): { groups: { slot: Slot; items: Item[] }[]; ids: string[] } {
  const byId = new Map(items.map((i) => [i.id, i]))
  const pieces = [...new Set(outfits.flatMap(outfitItemIds))].flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
  const worst = weather.length ? { feelsLike: Math.min(...weather.map((w) => w.feelsLike)), rain: weather.some((w) => w.rain) } : undefined
  const jacket = jacketHint(items, worst)?.item
  if (jacket && !pieces.includes(jacket)) pieces.push(jacket)
  const groups = SLOTS.map((slot) => ({ slot, items: pieces.filter((i) => i.slot === slot) })).filter((g) => g.items.length)
  return { groups, ids: groups.flatMap((g) => g.items.map((i) => i.id)) }
}
