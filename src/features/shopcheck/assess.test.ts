import { expect, test } from 'vitest'
import { hex, item } from '../../engine/testItems'
import { similarItems, verdict } from './assess'

const candidate = item('new', 'tshirt', { colors: hex('#c8312f') })

test('similar: same slot and colour family plus category or pattern; same category first; only active', () => {
  const items = [
    item('redTop', 'top', { colors: hex('#b02a2a') }),
    item('redShirt', 'tshirt', { colors: hex('#d0302a') }),
    item('redStriped', 'bluse', { colors: hex('#c8312f'), pattern: 'gestreift' }),
    item('blueShirt', 'tshirt', { colors: hex('#3767b0') }),
    item('redSkirt', 'rock', { colors: hex('#c8312f') }),
    item('oldRed', 'tshirt', { colors: hex('#c8312f'), status: 'archived' }),
  ]
  expect(similarItems(items, candidate).map((i) => i.id)).toEqual(['redShirt', 'redTop'])
})

test('verdict: honest for few or no outfits, mentions similar pieces', () => {
  expect(verdict(candidate, 0, 0)).toMatch(/kaum/)
  expect(verdict(candidate, 2, 0)).toMatch(/2 gute Outfits/)
  expect(verdict(candidate, 1, 0)).toMatch(/ein gutes Outfit/)
  expect(verdict(candidate, 12, 0)).toMatch(/richtig gut.*12 gute Outfits.*noch nicht/)
  expect(verdict(candidate, 12, 2)).toMatch(/2 ähnliche Teile/)
  expect(verdict(item('coat', 'mantel'), 0, 0)).toMatch(/noch nicht in Outfits/)
  expect(verdict(item('belt', 'guertel'), 3, 0)).toMatch(/3 gute Outfits/)
  expect(verdict(candidate, 12, 0, true)).toMatch(/fast das Gleiche.*wirklich noch einmal/)
  expect(verdict(candidate, 12, 0, true)).not.toMatch(/richtig gut/)
})
