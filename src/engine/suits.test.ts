import { describe, expect, test } from 'vitest'
import { seedItems } from '../dev/seedItems'
import { recommend, scoreAll, scoreOutfit } from './recommend'
import { suits } from './suits'
import { hex, item, NOW } from './testItems'
import type { EngineContext } from './types'

// "Steht dir" (Phase 6.7): main colour of the pieces near the face against the palette of her colour type.

const ctx = (over: Partial<EngineContext> = {}): EngineContext => ({ now: NOW, longUnwornDays: 60, ...over })
const winter = { colorType: 'winter' as const }
const autumn = { colorType: 'herbst' as const }

const royal = item('royal', 'tshirt', { colors: hex('#1f4fd1') })
const rust = item('rust', 'tshirt', { colors: hex('#b5532a') })
const jeans = item('jeans', 'jeans', { colors: hex('#4a6a8f') })
const sneaker = item('sneaker', 'sneaker', { colors: hex('#f2f2f2') })

describe('suits her colour type', () => {
  test('without a profile every score stays exactly as before', () => {
    const items = seedItems(NOW)
    const c = ctx({ occasion: 'alltag', weather: { feelsLike: 13, rain: false } })
    const before = scoreAll(items, c).scored
    expect(scoreAll(items, { ...c, profile: undefined }).scored).toEqual(before)
    // a pinned value from the weights before 6.7 guards against silent drift
    expect(scoreOutfit({ top: royal, bottom: jeans, shoes: sneaker }, ctx()).score).toBeCloseTo(0.8, 6)
  })

  test('a winter type gets a cool clear blue rather than rust, an autumn type the other way round', () => {
    expect(suits({ top: royal, bottom: jeans }, winter).score).toBeGreaterThan(suits({ top: rust, bottom: jeans }, winter).score)
    expect(suits({ top: rust, bottom: jeans }, autumn).score).toBeGreaterThan(suits({ top: royal, bottom: jeans }, autumn).score)
    const top = (p: typeof royal) => scoreOutfit({ top: p, bottom: jeans, shoes: sneaker }, ctx({ profile: winter })).score
    expect(top(royal)).toBeGreaterThan(top(rust))
  })

  test('only pieces near the face count: top, dress, layer – not trousers or shoes', () => {
    const redJeans = item('red-jeans', 'jeans', { colors: hex('#b5532a') })
    expect(suits({ top: royal, bottom: redJeans, shoes: sneaker }, winter).score).toBe(suits({ top: royal, bottom: jeans }, winter).score)
    const cardigan = item('cardigan', 'strickjacke', { colors: hex('#b5532a') })
    expect(suits({ top: royal, bottom: jeans, layer: cardigan }, winter).score).toBeLessThan(suits({ top: royal, bottom: jeans }, winter).score)
  })

  test('a good fit gives the reason "steht deinem Farbtyp"', () => {
    expect(suits({ top: royal, bottom: jeans }, winter).reason).toBe('steht deinem Farbtyp')
    expect(suits({ top: rust, bottom: jeans }, winter).reason).toBeUndefined()
  })

  test('with a profile the stack still comes out full', () => {
    const items = seedItems(NOW)
    expect(recommend(items, ctx({ profile: winter, weather: { feelsLike: 13, rain: false } }), 5).suggestions).toHaveLength(5)
  })
})
