import type { ClaudiaDB } from '../../db/db'
import { piecesOf } from '../../engine/factors'
import { learnPreferences } from '../../engine/preferences'
import type { EngineContext, Pieces } from '../../engine/types'
import type { Item, OutfitItems } from '../../types/domain'
import { engineSettings } from '../profile/profile'
import { NOT_WORN_DAYS_DEFAULT } from '../wardrobe/WardrobePage'

/** Active items and the engine context, as for "Mischen". */
export async function loadEngine(db: ClaudiaDB, now: number): Promise<{ items: Item[]; ctx: EngineContext }> {
  const [items, feedback, days, engine] = await Promise.all([db.items.where('status').equals('active').toArray(), db.feedback.toArray(), db.settings.get('notWornDays'), engineSettings(db)])
  return { items, ctx: { now, longUnwornDays: typeof days?.value === 'number' ? days.value : NOT_WORN_DAYS_DEFAULT, prefs: learnPreferences(feedback), ...engine } }
}

export const toOutfitItems = (p: Pieces): OutfitItems => ({ top: p.top?.id, bottom: p.bottom?.id, onepiece: p.onepiece?.id, shoes: p.shoes?.id, layer: p.layer?.id, belt: p.belt?.id })
export const piecesKey = (p: Pieces) => piecesOf(p).map((i) => i.id).toSorted().join('|')
