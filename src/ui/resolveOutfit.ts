import type { Id, Item, OutfitItems } from '../types/domain'
import type { CardPieces } from './OutfitCard'

const SLOTS = ['top', 'bottom', 'onepiece', 'shoes', 'layer', 'belt'] as const

/** Pieces of a stored outfit; items deleted since then are counted, not shown. */
export function resolveOutfit(o: OutfitItems, byId: ReadonlyMap<Id, Item>) {
  const ids = SLOTS.flatMap((s) => (o[s] ? [[s, o[s]] as const] : []))
  const pieces: CardPieces = Object.fromEntries(ids.flatMap(([s, id]) => (byId.has(id) ? [[s, byId.get(id)!]] : [])))
  return { pieces, ids: ids.map(([, id]) => id).filter((id) => byId.has(id)), missing: ids.filter(([, id]) => !byId.has(id)).length }
}
