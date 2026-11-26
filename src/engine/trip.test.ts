import { describe, expect, test } from 'vitest'
import { seedItems } from '../dev/seedItems'
import { piecesOf } from './factors'
import { recommend } from './recommend'
import { NOW } from './testItems'
import { planTrip, type TripDay } from './trip'
import type { EngineContext } from './types'
import { TRIP } from './weights'

// Phase 7.6: Claudia plans a trip – few pieces, many outfits, the weather of each day.

const ctx: EngineContext = { now: NOW, longUnwornDays: 60 }
const items = seedItems(NOW)
const mild = { feelsLike: 14, rain: false }
const days = (n: number, weather = mild): TripDay[] =>
  Array.from({ length: n }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, weather, occasions: ['alltag'] }))
const pieceIds = (plan: ReturnType<typeof planTrip>) => plan.flatMap((d) => (d.suggestion ? piecesOf(d.suggestion.pieces).map((i) => i.id) : []))
const outfitKey = (d: ReturnType<typeof planTrip>[number]) => piecesOf(d.suggestion!.pieces).map((i) => i.id).toSorted().join('|')

describe('planTrip', () => {
  test('one outfit per wished occasion and day, none twice, no piece more than TRIP.maxUses times', () => {
    const plan = planTrip(items, [...days(5), { date: '2026-12-06', weather: mild, occasions: ['alltag', 'ausgehen'] }], ctx)
    expect(plan.map((d) => [d.date, d.occasion])).toEqual([
      ['2026-12-01', 'alltag'],
      ['2026-12-02', 'alltag'],
      ['2026-12-03', 'alltag'],
      ['2026-12-04', 'alltag'],
      ['2026-12-05', 'alltag'],
      ['2026-12-06', 'alltag'],
      ['2026-12-06', 'ausgehen'],
    ])
    expect(plan.every((d) => d.suggestion)).toBe(true)
    expect(new Set(plan.map(outfitKey)).size).toBe(plan.length)
    const uses = new Map<string, number>()
    for (const id of pieceIds(plan)) uses.set(id, (uses.get(id) ?? 0) + 1)
    expect(Math.max(...uses.values())).toBeLessThanOrEqual(TRIP.maxUses)
  })

  test('with more days the number of pieces grows slower than the number of outfits', () => {
    const short = new Set(pieceIds(planTrip(items, days(3), ctx))).size
    const long = new Set(pieceIds(planTrip(items, days(7), ctx))).size
    expect(long - short).toBeLessThan(7 - 3)
    expect(long).toBeLessThan(7 * 3)
    // the suitcase bonus: three tops on the same jeans and shoes (without it, 6 pieces)
    expect(short).toBeLessThanOrEqual(5)
  })

  test('a long trip still fills every day, wearing a piece more often rather than leaving a day empty', () => {
    expect(planTrip(items, days(14), ctx).every((d) => d.suggestion)).toBe(true)
  })

  test('no rain-sensitive shoes on a rainy day', () => {
    const plan = planTrip(items, days(4, { feelsLike: 12, rain: true }), ctx)
    expect(plan.every((d) => d.suggestion && !d.suggestion.pieces.shoes?.weatherSensitive)).toBe(true)
  })

  test('planning a trip leaves the everyday stack untouched', () => {
    const before = recommend(items, { ...ctx, weather: mild }, 8)
    planTrip(items, days(5), ctx)
    expect(recommend(items, { ...ctx, weather: mild }, 8)).toEqual(before)
  })
})
