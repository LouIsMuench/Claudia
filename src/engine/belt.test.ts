import { describe, expect, test } from 'vitest'
import { pickBelt } from './belt'
import { outfitsWith, recommend, scoreAll, shuffle, type Suggestion } from './recommend'
import { hex, item, NOW } from './testItems'
import type { EngineContext } from './types'

// Belt (SPEC 6.2): added to an outfit like the layer, but never part of the score.

const ctx = (over: Partial<EngineContext> = {}): EngineContext => ({ now: NOW, longUnwornDays: 60, ...over })
const cool = { feelsLike: 12, rain: false }

const tee = item('tee', 'tshirt', { warmth: 1, colors: hex('#f5f5f2') })
const red = item('red', 'tshirt', { warmth: 1, colors: hex('#c0392b') })
const jeans = item('jeans', 'jeans', { beltLoops: true, colors: hex('#4a6a8f') })
const leggings = item('leggings', 'leggings')
const sneaker = item('sneaker', 'sneaker', { colors: hex('#f2f2f2') })
const brownBoots = item('boots', 'ankleboots', { colors: hex('#6b4a32') })
const cardigan = item('cardigan', 'strickjacke')
const black = item('belt-black', 'guertel', { occasions: [] })
const brown = item('belt-brown', 'guertel', { occasions: [], colors: hex('#7a4e2d') })
const fancy = item('belt-fancy', 'guertel', { occasions: [], formality: 5 })

const wardrobe = [tee, red, jeans, leggings, sneaker, brownBoots, cardigan]
const belts = [black, brown, fancy]
const plain = (s: Suggestion[]) => s.map((x) => ({ ...x, pieces: { ...x.pieces, belt: undefined } }))

describe('belt', () => {
  test('belts change no score, order or stack', () => {
    for (const c of [ctx(), ctx({ weather: cool, occasion: 'alltag' })]) {
      const without = scoreAll(wardrobe, c).scored
      const withBelts = scoreAll([...wardrobe, ...belts], c).scored
      expect(withBelts.some((s) => s.pieces.belt)).toBe(true)
      expect(plain(withBelts)).toEqual(plain(without))
      expect(plain(recommend([...wardrobe, ...belts], c, 5).suggestions)).toEqual(plain(recommend(wardrobe, c, 5).suggestions))
    }
  })

  test('only with belt loops on the bottom', () => {
    expect(pickBelt({ top: tee, bottom: leggings, shoes: sneaker }, belts, ctx())).toBeUndefined()
    expect(pickBelt({ top: tee, bottom: jeans, shoes: sneaker }, belts, ctx())?.id).toBe('belt-black')
  })

  test('colour: same as the shoes first, else neutral; a brown belt needs brown shoes', () => {
    expect(pickBelt({ top: tee, bottom: jeans, shoes: brownBoots }, belts, ctx())?.id).toBe('belt-brown')
    expect(pickBelt({ top: tee, bottom: jeans, shoes: sneaker }, [brown], ctx())).toBeUndefined()
    expect(pickBelt({ top: tee, bottom: jeans }, [brown, black], ctx())?.id).toBe('belt-black')
  })

  test('formality at most one level off the bottom, archived belts and other occasions stay out', () => {
    expect(pickBelt({ top: tee, bottom: jeans, shoes: sneaker }, [fancy], ctx())).toBeUndefined()
    expect(pickBelt({ top: tee, bottom: jeans, shoes: sneaker }, [{ ...black, status: 'archived' }], ctx())).toBeUndefined()
    expect(pickBelt({ top: tee, bottom: jeans, shoes: sneaker }, [{ ...black, occasions: ['festlich'] }], ctx({ occasion: 'alltag' }))).toBeUndefined()
  })

  test('learned taste breaks a tie', () => {
    const other = item('belt-other', 'guertel', { occasions: [] })
    const p = { top: tee, bottom: jeans, shoes: sneaker }
    expect(pickBelt(p, [black, other], ctx())?.id).toBe('belt-black')
    expect(pickBelt(p, [black, other], ctx({ prefs: { items: { 'belt-other': 0.5 }, pairs: {} } }))?.id).toBe('belt-other')
  })

  test('shuffle keeps a locked belt (and a looped bottom) or none', () => {
    const items = [...wardrobe, ...belts]
    expect(shuffle(items, ctx(), { belt: null }, () => 0)?.belt).toBeUndefined()
    const locked = shuffle(items, ctx(), { belt: 'belt-brown', shoes: 'sneaker' }, () => 0.99)
    expect(locked?.belt?.id).toBe('belt-brown')
    expect(locked?.bottom?.id).toBe('jeans')
  })

  test('an outfit swiped today with its belt does not come back', () => {
    const items = [tee, jeans, sneaker, black]
    const [first] = recommend(items, ctx(), 5).suggestions
    expect(first!.pieces.belt?.id).toBe('belt-black')
    expect(recommend(items, ctx({ seen: [['tee', 'jeans', 'sneaker', 'belt-black']] }), 5).suggestions).toHaveLength(0)
  })

  test('shop-check: a new belt counts the outfits with looped trousers it fits', () => {
    expect(outfitsWith([tee, jeans, sneaker], black, ctx()).length).toBeGreaterThan(0)
    expect(outfitsWith([tee, jeans, sneaker, brown], black, ctx()).length).toBeGreaterThan(0)
    expect(outfitsWith([tee, leggings, sneaker], black, ctx())).toHaveLength(0)
  })
})
