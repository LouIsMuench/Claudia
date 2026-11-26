import { describe, expect, test } from 'vitest'
import { seedItems } from '../dev/seedItems'
import { outfitsWith, recommend, scoreAll } from './recommend'
import { hex, item, NOW } from './testItems'
import { KNOBS, resolveWeights } from './tuning'
import type { EngineContext } from './types'
import { FACTOR_WEIGHTS, HOODIE_BONUS, SUITS, TUNING, VARIETY } from './weights'

// Her adjustments (Phase 6.9): multipliers on whitelisted knobs, bounded, factor weights normalised.

const ctx = (over: Partial<EngineContext> = {}): EngineContext => ({ now: NOW, longUnwornDays: 60, weather: { feelsLike: 13, rain: false }, ...over })
const items = seedItems(NOW)
const sum = (w: Record<string, number>) => Object.values(w).reduce((a, b) => a + b, 0)

describe('tuning', () => {
  test('without overrides the weights are exactly the defaults', () => {
    for (const t of [undefined, {}, null, 'x'] as unknown[]) {
      const r = resolveWeights(t, false)
      expect(r.factors).toEqual({ ...FACTOR_WEIGHTS, suits: 0 })
      expect(r.hoodieBonus).toBe(HOODIE_BONUS)
      expect(r.variety).toBe(VARIETY.penalty)
    }
    expect(resolveWeights(undefined, true).factors.suits).toBe(SUITS.weight)
    expect(resolveWeights(undefined, true).factors.color).toBe(FACTOR_WEIGHTS.color * (1 - SUITS.weight))
  })

  test('without overrides stacks are identical', () => {
    expect(scoreAll(items, ctx({ tuning: {} })).scored).toEqual(scoreAll(items, ctx()).scored)
    expect(recommend(items, ctx({ tuning: {} }), 5)).toEqual(recommend(items, ctx(), 5))
  })

  test('a knob changes its share, factor weights still sum to 1', () => {
    const r = resolveWeights({ color: 2 }, false)
    expect(sum(r.factors)).toBeCloseTo(1, 10)
    expect(r.factors.color / r.factors.style).toBeCloseTo((2 * FACTOR_WEIGHTS.color) / FACTOR_WEIGHTS.style, 10)
    expect(resolveWeights({ hoodie: 2, variety: 0.5 }, false)).toMatchObject({ hoodieBonus: 2 * HOODIE_BONUS, variety: 0.5 * VARIETY.penalty })
  })

  test('unknown knobs and junk are dropped, outliers clamped', () => {
    const r = resolveWeights({ color: 100, style: -3, warmth: 'viel', LAYER: 5, __proto__: 1 }, false)
    const clamped = resolveWeights({ color: TUNING.max, style: TUNING.min }, false)
    expect(r).toEqual(clamped)
    expect(KNOBS).not.toContain('LAYER')
  })

  test('the colour type knob does nothing without a profile', () => {
    expect(resolveWeights({ suits: 3 }, false).factors).toEqual({ ...FACTOR_WEIGHTS, suits: 0 })
  })

  test('more hoodie weight brings more hoodie outfits into the stack', () => {
    const hoodies = (t?: Record<string, number>) =>
      recommend(items, ctx({ occasion: 'alltag', tuning: t }), 10).suggestions.filter((s) => s.pieces.top?.category === 'hoodie').length
    expect(hoodies({ hoodie: TUNING.max })).toBeGreaterThanOrEqual(hoodies())
  })

  test('shop-check stays plausible at the knob limits', () => {
    const tee = item('new-tee', 'tshirt', { colors: hex('#f5f5f2') })
    const base = outfitsWith(items, tee, ctx({ weather: undefined })).length
    expect(base).toBeGreaterThan(0)
    for (const knob of KNOBS)
      for (const m of [TUNING.min, TUNING.max]) {
        const n = outfitsWith(items, tee, ctx({ weather: undefined, tuning: { [knob]: m } })).length
        expect(n, `${knob} ×${m}`).toBeGreaterThan(0)
      }
  })
})
