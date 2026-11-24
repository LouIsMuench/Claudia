import { expect, test } from 'vitest'
import { history, hoodieBonus, isLongNotWorn } from './history'
import { DAY, NOW, item } from './testItems'

const ctx = { now: NOW, longUnwornDays: 60 }

test('long not worn: last worn, or if never worn added, longer ago than the threshold', () => {
  expect(isLongNotWorn(item('a', 'top', { lastWornAt: NOW - 61 * DAY }), NOW, 60)).toBe(true)
  expect(isLongNotWorn(item('a', 'top', { lastWornAt: NOW - 10 * DAY, createdAt: NOW - 400 * DAY }), NOW, 60)).toBe(false)
  expect(isLongNotWorn(item('a', 'top', { createdAt: NOW - 90 * DAY }), NOW, 60)).toBe(true)
  expect(isLongNotWorn(item('a', 'top', { createdAt: NOW - 5 * DAY }), NOW, 60)).toBe(false)
})

test('long-unworn pieces lift the score and are named; recently worn pieces lower it', () => {
  const jeans = item('j', 'jeans')
  const forgotten = history({ top: item('t', 'tshirt'), bottom: item('b', 'hose', { lastWornAt: NOW - 90 * DAY }) }, ctx)
  const normal = history({ top: item('t', 'tshirt'), bottom: jeans }, ctx)
  const yesterday = history({ top: item('t', 'tshirt', { lastWornAt: NOW - DAY }), bottom: jeans }, ctx)
  expect(forgotten.score).toBeGreaterThan(normal.score)
  expect(forgotten.reason).toBe('Hose lange nicht getragen')
  expect(yesterday.score).toBeLessThan(normal.score)
  expect(history({ top: item('t', 'tshirt', { lastWornAt: NOW - 4 * DAY }), bottom: jeans }, ctx).score).toBe(normal.score)
})

test('a hoodie worn yesterday is punished less than other tops', () => {
  const jeans = item('j', 'jeans')
  const tee = history({ top: item('t', 'tshirt', { lastWornAt: NOW - DAY }), bottom: jeans }, ctx)
  const hoodie = history({ top: item('h', 'hoodie', { lastWornAt: NOW - DAY }), bottom: jeans }, ctx)
  const normal = history({ top: item('t', 'tshirt'), bottom: jeans }, ctx)
  expect(hoodie.score).toBeGreaterThan(tee.score)
  expect(hoodie.score).toBeLessThan(normal.score)
})

test('hoodie bonus for everyday, cosy and no occasion; for uni/work only with a casual bottom', () => {
  const hoodie = item('h', 'hoodie')
  const jeans = item('j', 'jeans', { styles: ['casual'] })
  const slacks = item('s', 'hose', { styles: ['klassisch'] })
  expect(hoodieBonus({ top: hoodie, bottom: jeans }).score).toBe(1)
  expect(hoodieBonus({ top: hoodie, bottom: jeans }, 'zuhause').score).toBe(1)
  expect(hoodieBonus({ top: hoodie, bottom: jeans }, 'uni-arbeit').score).toBe(1)
  expect(hoodieBonus({ top: hoodie, bottom: slacks }, 'uni-arbeit').score).toBe(0)
  expect(hoodieBonus({ top: hoodie, bottom: jeans }, 'date').score).toBe(0)
  expect(hoodieBonus({ top: item('t', 'tshirt'), bottom: jeans }).score).toBe(0)
})
