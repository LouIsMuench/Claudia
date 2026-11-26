import type { Id, Item } from '../types/domain'
import { piecesOf } from './factors'
import { scoreAll, type Suggestion } from './recommend'
import type { EngineContext, Weather } from './types'
import { TRIP } from './weights'

/** One trip day: its weather (if known) and one occasion per wished outfit. */
export interface TripDay {
  date: string
  weather?: Weather
  occasions: Id[]
}

export interface TripOutfit {
  date: string
  occasion: Id
  /** missing → nothing fits that day */
  suggestion?: Suggestion
}

const key = (s: Suggestion) => piecesOf(s.pieces).map((i) => i.id).toSorted().join('|')

/**
 * Greedy trip planner: day by day, the best outfit by score plus the "Koffer" bonus for pieces already packed,
 * never the same outfit twice and no piece more than TRIP.maxUses times (unless nothing else is left).
 */
export function planTrip(items: Item[], days: TripDay[], ctx: EngineContext): TripOutfit[] {
  const uses = new Map<Id, number>()
  const taken = new Set<string>()
  const ranked = (s: Suggestion) => {
    const pieces = piecesOf(s.pieces)
    return s.score + (TRIP.suitcase * pieces.filter((i) => uses.has(i.id)).length) / pieces.length
  }
  return days.flatMap((day) =>
    day.occasions.map((occasion) => {
      const fresh = scoreAll(items, { ...ctx, occasion, weather: day.weather }).scored.filter((s) => !taken.has(key(s)))
      const withinLimit = fresh.filter((s) => piecesOf(s.pieces).every((i) => (uses.get(i.id) ?? 0) < TRIP.maxUses))
      // a long trip: wear a piece more often rather than leave a day empty
      const fitting = withinLimit.length ? withinLimit : fresh
      const best = fitting.reduce<Suggestion | undefined>((b, s) => (!b || ranked(s) > ranked(b) ? s : b), undefined)
      if (!best) return { date: day.date, occasion }
      taken.add(key(best))
      for (const i of piecesOf(best.pieces)) uses.set(i.id, (uses.get(i.id) ?? 0) + 1)
      return { date: day.date, occasion, suggestion: best }
    }),
  )
}
