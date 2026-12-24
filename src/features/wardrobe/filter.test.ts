import { expect, test } from 'vitest'
import type { Item } from '../../types/domain'
import { activeFilterCount, filterItems } from './filter'

const DAY = 86_400_000
const NOW = 1000 * DAY

const item = (id: string, over: Partial<Item>): Item => ({
  id,
  createdAt: NOW - 200 * DAY,
  updatedAt: 0,
  photoOriginalId: '',
  photoCutoutId: '',
  thumbnailId: '',
  slot: 'top',
  category: 'tshirt',
  colors: [{ hex: '#ffffff', name: 'weiß', share: 1 }],
  pattern: 'uni',
  styles: ['casual'],
  occasions: ['alltag'],
  seasons: ['sommer'],
  warmth: 2,
  formality: 2,
  favorite: false,
  status: 'active',
  wearCount: 0,
  userEdited: false,
  ...over,
})

const items = [
  item('shirt', { lastWornAt: NOW - DAY }),
  item('jeans', { slot: 'bottom', category: 'jeans', colors: [{ hex: '#33507a', name: 'blau', share: 1 }], occasions: ['alltag', 'uni-arbeit'], favorite: true }),
  item('dress', { slot: 'onepiece', category: 'kleid', colors: [{ hex: '#c0392b', name: 'rot', share: 1 }], occasions: ['date'], seasons: ['sommer', 'fruehling'], styles: ['elegant'], createdAt: NOW - 5 * DAY }),
  item('old', { status: 'archived' }),
  item('out', { status: 'sortOut' }),
]
const ids = (f: Parameters<typeof filterItems>[1]) => filterItems(items, f, NOW, 60).map((i) => i.id)

test('no filter shows all active items', () => {
  expect(ids({})).toEqual(['shirt', 'jeans', 'dress'])
})

test('slot, category, colour family, occasion, season, style and favourites', () => {
  expect(ids({ slot: 'bottom' })).toEqual(['jeans'])
  expect(ids({ category: 'kleid' })).toEqual(['dress'])
  expect(ids({ colors: ['blau', 'rot'] })).toEqual(['jeans', 'dress'])
  expect(ids({ occasions: ['uni-arbeit'] })).toEqual(['jeans'])
  expect(ids({ seasons: ['fruehling'] })).toEqual(['dress'])
  expect(ids({ styles: ['elegant'] })).toEqual(['dress'])
  expect(ids({ favorites: true })).toEqual(['jeans'])
  expect(ids({ occasions: ['alltag'], colors: ['weiss'] })).toEqual(['shirt'])
})

test('long not worn: never-worn items count from when they were added', () => {
  // shirt worn yesterday, jeans never worn but added 200 days ago, dress added 5 days ago
  expect(ids({ notWorn: true })).toEqual(['jeans'])
})

test('archived shows only the archive, sorted out only the pile', () => {
  expect(ids({ status: 'archived' })).toEqual(['old'])
  expect(ids({ status: 'sortOut' })).toEqual(['out'])
})

test('activeFilterCount ignores slot and category', () => {
  expect(activeFilterCount({ slot: 'top', colors: ['rot'], notWorn: true, styles: [] })).toBe(2)
})
