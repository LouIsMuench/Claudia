import { expect, test } from 'vitest'
import { item } from '../../engine/testItems'
import { packingList } from './packing'

const items = [
  item('tee', 'tshirt'),
  item('jeans', 'jeans'),
  item('sneaker', 'sneaker'),
  item('light', 'jacke', { warmth: 2 }),
  item('coat', 'mantel', { warmth: 5 }),
  item('blouse', 'bluse'),
]

test('pieces from the plans once each, grouped by kind in slot order, plus the jacket for the coldest and wettest day', () => {
  const list = packingList([{ top: 'tee', bottom: 'jeans', shoes: 'sneaker' }, { top: 'blouse', bottom: 'jeans', shoes: 'sneaker' }], items, [
    { feelsLike: 14, rain: false },
    { feelsLike: 2, rain: true },
  ])
  expect(list.groups.map((g) => [g.slot, g.items.map((i) => i.id)])).toEqual([
    ['top', ['tee', 'blouse']],
    ['bottom', ['jeans']],
    ['shoes', ['sneaker']],
    ['outerwear', ['coat']],
  ])
  expect(list.ids).toEqual(['tee', 'blouse', 'jeans', 'sneaker', 'coat'])
})

test('warm dry trip: no jacket; deleted pieces are skipped', () => {
  const list = packingList([{ top: 'tee', bottom: 'gone' }], items, [{ feelsLike: 24, rain: false }])
  expect(list.groups.map((g) => g.slot)).toEqual(['top'])
})
