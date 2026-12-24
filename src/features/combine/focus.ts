// "Outfits mit diesem Teil" (item detail → /kombinieren?teil=<id>): which row the piece belongs in.
import { rolesOf } from '../../engine/filters'
import type { Item } from '../../types/domain'

export const FOCUS_PARAM = 'teil'

export type FocusRow = 'top' | 'bottom' | 'onepiece' | 'shoes' | 'layer'

/**
 * The row that holds this piece, or undefined if "Kombinieren" has none for it
 * (a jacket or an accessory is never part of an outfit, SPEC 6.2).
 * A zip hoodie can be a top and a layer; it goes in "Darüber", where she can still swipe it away.
 */
export function focusRow(item: Item): FocusRow | undefined {
  const roles = rolesOf(item)
  if (roles.includes('layer')) return 'layer'
  return (['onepiece', 'top', 'bottom', 'shoes'] as const).find((r) => roles.includes(r))
}
