import { describe, expect, test } from 'vitest'
import { warmthFit } from './factors'
import { outfitsWith, recommend, scoreAll, shuffle } from './recommend'
import { item, NOW } from './testItems'
import type { EngineContext, Pieces } from './types'

// Layering (SPEC 6.2): an open piece (cardigan, blazer, vest, zip hoodie) over a thin top or a dress, only when it is cool.

const ctx = (over: Partial<EngineContext> = {}): EngineContext => ({ now: NOW, longUnwornDays: 60, ...over })
const cool = { feelsLike: 12, rain: false }
const warm = { feelsLike: 24, rain: false }

const tee = item('tee', 'tshirt', { warmth: 1 })
const jeans = item('jeans', 'jeans', { warmth: 3 })
const sneaker = item('sneaker', 'sneaker', { warmth: 2 })
const cardigan = item('cardigan', 'strickjacke', { warmth: 3 })
const zip = item('zip', 'sweatjacke', { warmth: 3 })
const hoodie = item('hoodie', 'hoodie', { warmth: 4 })
const dress = item('dress', 'kleid', { warmth: 2 })

const layerOf = (p: Pieces) => p.layer?.id

describe('layering', () => {
  test('when it is cool, a cardigan goes over a tee, and the outfit shows up once (best variant only)', () => {
    const { suggestions } = recommend([tee, jeans, sneaker, cardigan], ctx({ weather: cool }), 10)
    expect(suggestions).toHaveLength(1)
    expect(layerOf(suggestions[0]!.pieces)).toBe('cardigan')
  })

  test('no layer when it is warm, and none without weather', () => {
    expect(layerOf(recommend([tee, jeans, sneaker, cardigan], ctx({ weather: warm }), 10).suggestions[0]!.pieces)).toBeUndefined()
    expect(scoreAll([tee, jeans, sneaker, cardigan], ctx()).scored.every((s) => !s.pieces.layer)).toBe(true)
  })

  test('top plus layer counts as one warmer upper body: max of both plus one', () => {
    // upper 3 + 1 = 4, jeans 3, sneaker 2 → mean 3 = ideal at 12 °C
    expect(warmthFit({ top: tee, bottom: jeans, shoes: sneaker, layer: cardigan }, cool).score).toBe(1)
  })

  test('nothing goes over a hoodie or pullover', () => {
    const { scored } = scoreAll([hoodie, jeans, sneaker, cardigan], ctx({ weather: { feelsLike: 8, rain: false } }))
    expect(scored.length).toBeGreaterThan(0)
    expect(scored.every((s) => !s.pieces.layer)).toBe(true)
  })

  test('a zip hoodie can be the top on its own, but never top and layer at once', () => {
    const alone = scoreAll([zip, jeans, sneaker], ctx({ weather: cool })).scored
    expect(alone.map((s) => s.pieces.top?.id)).toEqual(['zip'])
    expect(alone[0]!.pieces.layer).toBeUndefined()
    const both = scoreAll([tee, zip, jeans, sneaker], ctx({ weather: cool })).scored
    expect(both.some((s) => s.pieces.top?.id === 'tee' && s.pieces.layer?.id === 'zip')).toBe(true)
    expect(both.every((s) => s.pieces.top?.id !== s.pieces.layer?.id)).toBe(true)
  })

  test('a layer goes over a dress too', () => {
    const { suggestions } = recommend([dress, sneaker, cardigan], ctx({ weather: cool }), 10)
    expect(suggestions[0]!.pieces).toMatchObject({ onepiece: dress, layer: cardigan })
  })

  test('the layer counts for the one-loud-pattern rule', () => {
    const striped = item('striped', 'tshirt', { warmth: 1, pattern: 'gestreift' })
    const checked = item('checked', 'strickjacke', { warmth: 3, pattern: 'kariert' })
    expect(scoreAll([striped, jeans, sneaker, checked], ctx({ weather: cool })).scored.every((s) => !s.pieces.layer)).toBe(true)
  })

  test('a layer needs the occasion like every piece', () => {
    const office = item('blazer', 'blazer', { warmth: 3, occasions: ['uni-arbeit'] })
    expect(scoreAll([tee, jeans, sneaker, office], ctx({ weather: cool, occasion: 'alltag' })).scored.every((s) => !s.pieces.layer)).toBe(true)
  })

  test('shuffle keeps a locked layer, and a lock to "no layer"', () => {
    const items = [tee, jeans, sneaker, cardigan]
    expect(shuffle(items, ctx({ weather: cool }), { layer: null }, () => 0)?.layer).toBeUndefined()
    expect(shuffle(items, ctx({ weather: warm }), { layer: 'cardigan' }, () => 0)?.layer?.id).toBe('cardigan')
  })

  test('shop-check: a zip hoodie brings outfits as a top', () => {
    expect(outfitsWith([jeans, sneaker], zip, ctx()).length).toBeGreaterThan(0)
  })
})
