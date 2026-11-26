import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { learnPreferences } from '../../engine/preferences'
import { recommend, type Suggestion } from '../../engine/recommend'
import type { EmptyReason, Weather } from '../../engine/types'
import type { Id } from '../../types/domain'
import { engineSettings } from '../profile/profile'
import { everydayItems } from '../../engine/reserve'
import { localDay } from '../../lib/format'
import { tripState } from '../trips/tripState'
import { NOT_WORN_DAYS_DEFAULT } from '../wardrobe/WardrobePage'

const STACK_SIZE = 10

export const suggestionKey = (s: Suggestion) => [s.pieces.top, s.pieces.bottom, s.pieces.onepiece, s.pieces.shoes, s.pieces.layer, s.pieces.belt].map((i) => i?.id ?? '').join('|')

interface Stack {
  key: string
  suggestions: Suggestion[]
  empty?: EmptyReason
}

/**
 * Claudia's stack, computed once per occasion/weather/refresh and then only popped by swipes.
 * Deliberately not a live query: every swipe writes feedback or wear data and must not reshuffle the cards.
 */
export function useStack(occasion: Id | undefined, weather: Weather | undefined, ready: boolean, refresh: number) {
  const key = `${occasion}|${weather?.feelsLike}|${weather?.rain}|${refresh}`
  const [stack, setStack] = useState<Stack>()

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    void (async () => {
      const [items, feedback, days, engine, { trips, plans }] = await Promise.all([db.items.toArray(), db.feedback.toArray(), db.settings.get('notWornDays'), engineSettings(db), tripState(db)])
      const now = Date.now()
      const startOfDay = new Date(now).setHours(0, 0, 0, 0)
      const ctx = {
        now,
        seen: feedback.filter((f) => f.createdAt >= startOfDay).map((f) => f.itemIds),
        occasion,
        weather,
        longUnwornDays: typeof days?.value === 'number' ? days.value : NOT_WORN_DAYS_DEFAULT,
        prefs: learnPreferences(feedback),
        ...engine,
      }
      const { suggestions, empty } = recommend(everydayItems(items, trips, plans, localDay(now)), ctx, STACK_SIZE)
      if (!cancelled) setStack({ key, suggestions, empty })
    })()
    return () => {
      cancelled = true
    }
    // the key covers occasion, weather and refresh
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready])

  const pop = () => setStack((s) => s && { ...s, suggestions: s.suggestions.slice(1) })
  return { stack: stack?.key === key ? stack : undefined, pop }
}
