import { isLongNotWorn } from '../../engine/history'
import { colorFamily, type ColorFamily } from '../../lib/colors'
import type { Category, Id, Item, ItemStatus, Season, Slot, Style } from '../../types/domain'

export interface CatalogFilter {
  slot?: Slot
  category?: Category
  colors?: ColorFamily[]
  occasions?: Id[]
  seasons?: Season[]
  styles?: Style[]
  favorites?: boolean
  notWorn?: boolean
  /** show the archive or the sorted-out pieces instead of the active wardrobe */
  status?: Exclude<ItemStatus, 'active'>
}

const overlaps = <T,>(wanted: T[] | undefined, has: T[]) => !wanted?.length || wanted.some((w) => has.includes(w))

/** Active (or, with `status`, archived or sorted-out) items matching every set filter; within one filter (e.g. two colours) any value matches. */
export function filterItems(items: Item[], f: CatalogFilter, now: number, notWornDays: number): Item[] {
  return items.filter(
    (item) =>
      item.status === (f.status ?? 'active') &&
      (!f.slot || item.slot === f.slot) &&
      (!f.category || item.category === f.category) &&
      overlaps(f.colors, item.colors.map((c) => colorFamily(c.hex))) &&
      overlaps(f.occasions, item.occasions) &&
      overlaps(f.seasons, item.seasons) &&
      overlaps(f.styles, item.styles) &&
      (!f.favorites || item.favorite) &&
      (!f.notWorn || isLongNotWorn(item, now, notWornDays)),
  )
}

/** Number of set filters besides slot/category (for the "Filter (2)" button). */
export const activeFilterCount = (f: CatalogFilter) =>
  [f.colors?.length, f.occasions?.length, f.seasons?.length, f.styles?.length, f.favorites, f.notWorn, f.status].filter(Boolean).length
