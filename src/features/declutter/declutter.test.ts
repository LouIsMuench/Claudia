import { expect, test } from 'vitest'
import { DAY, item, NOW } from '../../engine/testItems'
import { declutterCandidates, KEEP_DAYS, sanitizeKept, withKept } from './declutter'

const piece = (id: string, daysAgo?: number, status: 'active' | 'archived' = 'active') => ({
  ...item(id, 'tshirt'),
  status,
  createdAt: NOW - 400 * DAY,
  lastWornAt: daysAgo === undefined ? undefined : NOW - daysAgo * DAY,
})

test('the pile holds long unworn active pieces, longest unworn first', () => {
  const items = [piece('recent', 3), piece('old', 200), piece('never'), piece('gone', 300, 'archived')]
  expect(declutterCandidates(items, {}, NOW, 60).map((i) => i.id)).toEqual(['never', 'old'])
})

test('a kept piece stays out until the next season', () => {
  const items = [piece('old', 200)]
  expect(declutterCandidates(items, { old: NOW - 10 * DAY }, NOW, 60)).toHaveLength(0)
  expect(declutterCandidates(items, { old: NOW - (KEEP_DAYS + 1) * DAY }, NOW, 60)).toHaveLength(1)
})

test('keeping prunes decisions that are due again', () => {
  const kept = withKept({ stale: NOW - (KEEP_DAYS + 1) * DAY, fresh: NOW - DAY }, 'new', NOW)
  expect(Object.keys(kept).toSorted()).toEqual(['fresh', 'new'])
})

test('a broken setting from a backup gives an empty map', () => {
  expect(sanitizeKept({ a: 1, b: 'nope', '': 2 })).toEqual({ a: 1 })
  expect(sanitizeKept('kaputt')).toEqual({})
})
