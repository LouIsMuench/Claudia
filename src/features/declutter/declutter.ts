import { isLongNotWorn } from '../../engine/history'
import type { Id, Item } from '../../types/domain'

/** How long a "Behalten" keeps a piece out of the pile: it should come back a season later, not tomorrow. */
export const KEEP_DAYS = 180
const DAY = 86_400_000

/** Her "keep" decisions: item id → when she decided. Travels in the backup, it is her decision, not the device's. */
export type Kept = Record<Id, number>

/** The setting is storage like any other, so a foreign or old backup must not break the pile. */
export function sanitizeKept(raw: unknown): Kept {
  if (typeof raw !== 'object' || raw === null) return {}
  return Object.fromEntries(Object.entries(raw).filter(([id, at]) => id && typeof at === 'number' && Number.isFinite(at)))
}

/** Pieces she has not worn in a long time and has not just decided to keep, the longest unworn first. */
export function declutterCandidates(items: Item[], kept: Kept, now: number, longUnwornDays: number): Item[] {
  return items
    .filter((i) => i.status === 'active' && isLongNotWorn(i, now, longUnwornDays) && now - (kept[i.id] ?? 0) > KEEP_DAYS * DAY)
    .toSorted((a, b) => (a.lastWornAt ?? a.createdAt) - (b.lastWornAt ?? b.createdAt))
}

/** Adds her decision and drops the ones that are due again, so the setting cannot grow forever. */
export function withKept(kept: Kept, id: Id, now: number): Kept {
  const fresh = Object.entries(kept).filter(([, at]) => now - at <= KEEP_DAYS * DAY)
  return { ...Object.fromEntries(fresh), [id]: now }
}
