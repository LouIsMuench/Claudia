import { expect, test } from 'vitest'
import { learnPreferences } from './preferences'
import { jacketHint, outfitsWith, recommend, shuffle } from './recommend'
import { SHOPCHECK } from './weights'
import { DAY, NOW, hex, item } from './testItems'
import type { Item } from '../types/domain'

const ctx = { now: NOW, longUnwornDays: 60 }

const tops = ['#c8312f', '#111111', '#f7f7f5', '#9a9a9a', '#3767b0'].map((h, i) => item(`top${i}`, 'top', { colors: hex(h) }))
const bottoms = [item('jeans', 'jeans', { colors: hex('#4a6a8f') }), item('black', 'hose')]
const sneaker = item('sneaker', 'sneaker', { colors: hex('#f7f7f5') })
const wardrobe: Item[] = [...tops, ...bottoms, sneaker]
const key = (s: { pieces: { top?: Item; bottom?: Item } }) => `${s.pieces.top?.id}+${s.pieces.bottom?.id}`

test('the stack is sorted by score, has a reason for every outfit and no duplicates', () => {
  const { suggestions } = recommend(wardrobe, ctx, 6)
  expect(suggestions).toHaveLength(6)
  expect(new Set(suggestions.map(key)).size).toBe(6)
  for (const s of suggestions) {
    expect(s.reason.length).toBeGreaterThan(3)
    expect(s.reason[0]).toBe(s.reason[0]!.toUpperCase())
  }
})

test('variety: the same top does not fill the stack', () => {
  // one clearly best top (red accent) would win every slot without the variety rule
  const { suggestions } = recommend(wardrobe, ctx, 4)
  const topCount = suggestions.filter((s) => s.pieces.top?.id === 'top0').length
  expect(topCount).toBeLessThanOrEqual(2)
})

test('hoodies come up in a stack on an everyday occasion and may repeat more often', () => {
  const hoodie = item('hoodie', 'hoodie', { colors: hex('#9a9a9a'), lastWornAt: NOW - 2 * DAY })
  const { suggestions } = recommend([...wardrobe, hoodie], { ...ctx, occasion: 'alltag' }, 5)
  expect(suggestions.filter((s) => s.pieces.top?.id === 'hoodie').length).toBeGreaterThanOrEqual(2)
})

test('learned likes move an outfit up', () => {
  const before = recommend(wardrobe, ctx, 10).suggestions.findIndex((s) => key(s) === 'top3+black')
  const prefs = learnPreferences([1, 2, 3].map((i) => ({ itemIds: ['top3', 'black', 'sneaker'], verdict: 'like' as const, createdAt: i })))
  const after = recommend(wardrobe, { ...ctx, prefs }, 10).suggestions.findIndex((s) => key(s) === 'top3+black')
  expect(after).toBeLessThan(before)
})

test('the reason puts the most telling keywords first: history, taste, hoodie before colour, weather, style, occasion', () => {
  const forgotten = item('skirt', 'rock', { colors: hex('#111111'), styles: ['elegant'], lastWornAt: NOW - 100 * DAY })
  const [best] = recommend([tops[0]!, forgotten], { ...ctx, weather: { feelsLike: 14, rain: false } }, 1).suggestions
  expect(best!.reason).toBe('Rock lange nicht getragen, Neutral + Akzentfarbe, passt zu 14 °C')
})

test('an empty stack passes the reason on', () => {
  expect(recommend([tops[0]!], ctx, 5)).toEqual({ suggestions: [], empty: { slot: 'bottom', filter: 'none' } })
})

test('shuffle keeps locked pieces, varies the rest with the random source, and relaxes filters if needed', () => {
  const locks = { top: 'top1' }
  const a = shuffle(wardrobe, ctx, locks, () => 0)
  const b = shuffle(wardrobe, ctx, locks, () => 0.99)
  expect(a?.top?.id).toBe('top1')
  expect(b?.top?.id).toBe('top1')
  expect(a?.shoes?.id).toBe('sneaker')
  const shorts = item('shorts', 'shorts', { warmth: 1 })
  const cold = { ...ctx, weather: { feelsLike: 2, rain: false } }
  expect(shuffle([...wardrobe, shorts], cold, { bottom: 'shorts' }, () => 0)?.bottom?.id).toBe('shorts')
  expect(shuffle([tops[0]!], ctx, {}, () => 0)).toBeUndefined()
})

test('jacket hint when it is cool or rainy, never a jacket in the outfit', () => {
  const coat = item('coat', 'mantel', { warmth: 5 })
  const light = item('light', 'jacke', { warmth: 2 })
  expect(jacketHint([coat, light], { feelsLike: 22, rain: false })).toBeUndefined()
  expect(jacketHint([coat, light], undefined)).toBeUndefined()
  expect(jacketHint([coat, light], { feelsLike: 3, rain: false })).toEqual({ item: coat, text: 'Heute 3 °C – nimm deinen Mantel mit.' })
  expect(jacketHint([coat, light], { feelsLike: 17, rain: true })).toEqual({ item: light, text: 'Heute 17 °C und Regen – nimm deine Jacke mit.' })
  expect(jacketHint([], { feelsLike: 3, rain: false })).toEqual({ text: 'Heute 3 °C – zieh dir eine warme Jacke an.' })
  expect(recommend([...wardrobe, coat], ctx, 50).suggestions.some((s) => Object.values(s.pieces).includes(coat))).toBe(false)
})

test('shuffle stays in the chosen mode: separates or dress', () => {
  const dress = item('dress', 'kleid', { colors: hex('#111111') })
  for (const r of [0, 0.3, 0.6, 0.99]) {
    expect(shuffle([...wardrobe, dress], ctx, {}, () => r, 'separates')?.onepiece).toBeUndefined()
    expect(shuffle([...wardrobe, dress], ctx, {}, () => r, 'onepiece')?.onepiece?.id).toBe('dress')
  }
})

test('outfits already swiped today are left out of a new stack', () => {
  const first = recommend(wardrobe, ctx, 3).suggestions
  const seen = first.map((s) => Object.values(s.pieces).map((i) => i!.id))
  const again = recommend(wardrobe, { ...ctx, seen }, 3).suggestions
  expect(again.some((s) => first.some((f) => key(f) === key(s) && f.pieces.shoes?.id === s.pieces.shoes?.id))).toBe(false)
})

test('shop-check: only good outfits that contain the candidate, best first', () => {
  const candidate = item('new', 'tshirt', { colors: hex('#f7f7f5') })
  const good = outfitsWith(wardrobe, candidate, ctx)
  expect(good.length).toBeGreaterThan(0)
  for (const s of good) {
    expect(s.pieces.top?.id).toBe('new')
    expect(s.score).toBeGreaterThanOrEqual(SHOPCHECK.minScore)
  }
  expect(good.map((s) => s.score)).toEqual(good.map((s) => s.score).toSorted((a, b) => b - a))
})

test('shop-check: a piece that clashes with the wardrobe counts fewer good outfits', () => {
  const fits = item('fits', 'tshirt', { colors: hex('#f7f7f5') })
  const clashes = item('clashes', 'top', { colors: hex('#e0218a'), pattern: 'gebluemt', styles: ['elegant'], formality: 5, warmth: 5 })
  expect(outfitsWith(wardrobe, clashes, ctx).length).toBeLessThan(outfitsWith(wardrobe, fits, ctx).length)
})

test('shop-check: jackets are not combined yet, so they give no outfits', () => {
  expect(outfitsWith(wardrobe, item('coat', 'mantel'), ctx)).toEqual([])
})
