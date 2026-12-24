// "Mein Schrank in Zahlen": everything from the wear log and the pieces, no API call.
// Pure like the engine: data and time come in as parameters, so the numbers are testable.
import type { Item, WearLog } from '../../types/domain'
import { localDay } from '../../lib/format'

const DAY = 86_400_000
/** window for "wie viel trägst du wirklich?" */
export const RECENT_DAYS = 90
/** how many pieces each list shows */
export const LIST_SIZE = 5

export interface ItemStat {
  item: Item
  /** euros per wear; undefined without a price or without a single wear */
  perWear?: number
}

export interface WardrobeStats {
  active: number
  /** pieces worn at least once in the last RECENT_DAYS */
  recentlyWorn: number
  /** pieces never worn at all */
  neverWorn: Item[]
  mostWorn: Item[]
  /** the most expensive pieces per wear: what she paid least often off */
  costliestPerWear: ItemStat[]
  /** euros she entered a price for, and how many pieces that was */
  priced: { count: number; totalEuro: number }
}

/** Pieces, wear counts and prices boiled down to the few numbers that say something. */
export function wardrobeStats(items: Item[], wearLogs: WearLog[], now: number): WardrobeStats {
  const active = items.filter((i) => i.status === 'active')
  const since = localDay(now - RECENT_DAYS * DAY)
  const recent = new Set(wearLogs.filter((l) => l.date >= since).flatMap((l) => l.itemIds))
  const byWear = active.toSorted((a, b) => b.wearCount - a.wearCount)
  const withPrice = active.filter((i) => i.price !== undefined && i.price > 0)
  return {
    active: active.length,
    recentlyWorn: active.filter((i) => recent.has(i.id)).length,
    neverWorn: active.filter((i) => i.wearCount === 0).toSorted((a, b) => a.createdAt - b.createdAt).slice(0, LIST_SIZE),
    mostWorn: byWear.filter((i) => i.wearCount > 0).slice(0, LIST_SIZE),
    costliestPerWear: withPrice
      .map((i) => ({ item: i, perWear: i.wearCount > 0 ? i.price! / i.wearCount : undefined }))
      // never worn first: that is where a price hurts most
      .toSorted((a, b) => (b.perWear ?? Infinity) - (a.perWear ?? Infinity))
      .slice(0, LIST_SIZE),
    priced: { count: withPrice.length, totalEuro: withPrice.reduce((sum, i) => sum + i.price!, 0) },
  }
}

/** The main colour of each piece, as "besitze ich" against "trage ich", biggest share first. */
export function colorShares(items: Item[]): { name: string; hex: string; owned: number; worn: number }[] {
  const active = items.filter((i) => i.status === 'active' && i.colors.length)
  const by = new Map<string, { name: string; hex: string; owned: number; worn: number }>()
  for (const i of active) {
    const main = i.colors[0]!
    const row = by.get(main.name) ?? { name: main.name, hex: main.hex, owned: 0, worn: 0 }
    row.owned += 1
    row.worn += i.wearCount
    by.set(main.name, row)
  }
  return [...by.values()].toSorted((a, b) => b.owned - a.owned)
}
