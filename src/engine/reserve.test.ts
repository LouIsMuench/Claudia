import { describe, expect, test } from 'vitest'
import type { Plan, Trip } from '../types/domain'
import { everydayItems, reservedItemIds } from './reserve'
import { item } from './testItems'

// Phase 7.10: pieces planned for a trip are kept out of everyday suggestions from 3 days before departure.

const trip = { id: 't', start: '2026-12-10', end: '2026-12-12' } as Trip
const plans = [
  { tripId: 't', items: { top: 'a', bottom: 'b', accessories: ['x'] } },
  { tripId: 't', items: { top: 'c', bottom: 'b' } },
  { items: { top: 'd' } }, // a single planned day, no trip
] as Plan[]
const items = ['a', 'b', 'c', 'd', 'e'].map((id) => item(id, 'tshirt'))
const ids = (list: { id: string }[]) => list.map((i) => i.id)

describe('reserved trip pieces', () => {
  test('without a trip everything stays as it is', () => {
    expect(reservedItemIds([], plans, '2026-12-09').size).toBe(0)
    expect(everydayItems(items, [], plans, '2026-12-09')).toBe(items)
  })

  test('the day before the reservation nothing is reserved yet', () => {
    expect(reservedItemIds([trip], plans, '2026-12-06').size).toBe(0)
    expect(everydayItems(items, [trip], plans, '2026-12-06')).toBe(items)
  })

  test('from 3 days before departure to the last day the trip pieces are reserved', () => {
    for (const day of ['2026-12-07', '2026-12-09', '2026-12-12']) expect([...reservedItemIds([trip], plans, day)].toSorted()).toEqual(['a', 'b', 'c', 'x'])
    expect(reservedItemIds([trip], plans, '2026-12-13').size).toBe(0)
    expect(ids(everydayItems(items, [trip], plans, '2026-12-08'))).toEqual(['d', 'e'])
  })

  test('on the trip itself only the packed pieces are there', () => {
    expect(ids(everydayItems(items, [trip], plans, '2026-12-11'))).toEqual(['a', 'b', 'c'])
  })
})
