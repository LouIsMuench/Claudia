import { expect, test } from 'vitest'
import { item, NOW, hex } from '../../engine/testItems'
import { localDay } from '../../lib/format'
import type { WearLog } from '../../types/domain'
import { colorShares, RECENT_DAYS, wardrobeStats } from './stats'

const DAY = 86_400_000
const log = (id: string, dayOffset: number, itemIds: string[]): WearLog => ({ id, date: localDay(NOW - dayOffset * DAY), itemIds })

const items = [
  item('oft', 'tshirt', { wearCount: 12, price: 20 }),
  item('selten', 'hose', { wearCount: 1, price: 150 }),
  item('nie', 'kleid', { wearCount: 0, price: 80 }),
  item('nie-gratis', 'rock', { wearCount: 0, createdAt: NOW - 400 * DAY }),
  item('weg', 'pullover', { wearCount: 9, status: 'archived' }),
]

test('counts only the active wardrobe and what she really wore lately', () => {
  const s = wardrobeStats(items, [log('l1', 3, ['oft']), log('l2', RECENT_DAYS + 10, ['selten'])], NOW)
  expect(s.active).toBe(4)
  // 'selten' was worn, but outside the window
  expect(s.recentlyWorn).toBe(1)
  expect(s.mostWorn.map((i) => i.id)).toEqual(['oft', 'selten'])
})

test('never worn is oldest first, so the longest-ignored piece comes up', () => {
  const s = wardrobeStats(items, [], NOW)
  expect(s.neverWorn.map((i) => i.id)).toEqual(['nie-gratis', 'nie'])
})

test('cost per wear: never worn hurts most, a piece without a price is left out', () => {
  const s = wardrobeStats(items, [], NOW)
  expect(s.costliestPerWear.map((x) => [x.item.id, x.perWear])).toEqual([
    ['nie', undefined],
    ['selten', 150],
    ['oft', 20 / 12],
  ])
  expect(s.priced).toEqual({ count: 3, totalEuro: 250 })
})

test('colours compare owning against wearing, by main colour', () => {
  const colored = [
    item('a', 'tshirt', { colors: hex('#000000'), wearCount: 5 }),
    item('b', 'hose', { colors: hex('#000000'), wearCount: 1 }),
    item('c', 'kleid', { colors: hex('#ff0000'), wearCount: 9 }),
  ]
  expect(colorShares(colored)).toEqual([
    { name: '#000000', hex: '#000000', owned: 2, worn: 6 },
    { name: '#ff0000', hex: '#ff0000', owned: 1, worn: 9 },
  ])
})
