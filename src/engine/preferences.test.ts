import { expect, test } from 'vitest'
import { learnPreferences, pairKey, preference } from './preferences'
import { item } from './testItems'

const fb = (itemIds: string[], verdict: 'like' | 'dislike' | 'wearToday', createdAt = 0) => ({ itemIds, verdict, createdAt })

test('weights start at 0, move up on like and down on dislike, and stay within [-1, 1]', () => {
  expect(learnPreferences([]).items).toEqual({})
  const liked = learnPreferences([fb(['a', 'b'], 'like')])
  expect(liked.items.a).toBeGreaterThan(0)
  expect(liked.pairs[pairKey('b', 'a')]).toBe(liked.items.a)
  expect(learnPreferences([fb(['a'], 'dislike')]).items.a).toBeLessThan(0)
  const many = learnPreferences(Array.from({ length: 50 }, () => fb(['a'], 'like')))
  expect(many.items.a).toBe(1)
})

test('"wear today" teaches more than a like', () => {
  expect(learnPreferences([fb(['a'], 'wearToday')]).items.a).toBeGreaterThan(learnPreferences([fb(['a'], 'like')]).items.a!)
})

test('feedback is replayed in time order', () => {
  const a = learnPreferences([fb(['a'], 'dislike', 2), fb(['a'], 'like', 1)])
  const b = learnPreferences([fb(['a'], 'like', 1), fb(['a'], 'dislike', 2)])
  expect(a).toEqual(b)
})

test('preference factor: liked pieces and pairs score above 0.5, disliked below, unknown exactly 0.5', () => {
  const top = item('t', 'top')
  const bottom = item('b', 'hose')
  const prefs = learnPreferences([fb(['t', 'b'], 'like'), fb(['t', 'b'], 'like')])
  expect(preference({ top, bottom }, prefs).score).toBeGreaterThan(0.5)
  expect(preference({ top, bottom }, learnPreferences([fb(['t'], 'dislike')])).score).toBeLessThan(0.5)
  expect(preference({ top, bottom }, learnPreferences([])).score).toBe(0.5)
})
