import { expect, test } from 'vitest'
import { formality, shoesFit, styleCoherence, warmthFit } from './factors'
import { item } from './testItems'

const top = (f: number, over = {}) => item('top', 'top', { formality: f as 1, ...over })
const bottom = (f: number, over = {}) => item('bottom', 'hose', { formality: f as 1, ...over })
const shoes = (f: number, over = {}) => item('shoes', 'sneaker', { formality: f as 1, ...over })

test('formality: pieces at most one level apart, and close to the occasion', () => {
  expect(formality({ top: top(2), bottom: bottom(3) }).score).toBe(1)
  expect(formality({ top: top(1), bottom: bottom(4) }).score).toBeLessThan(0.5)
  const party = formality({ top: top(4), bottom: bottom(4) }, 'festlich')
  const casualAtGala = formality({ top: top(1), bottom: bottom(1) }, 'festlich')
  expect(party.score).toBeGreaterThan(casualAtGala.score)
  expect(party.reason).toBe('passt zum Anlass')
  expect(casualAtGala.reason).toBeUndefined()
})

test('shoes fit the formality of the clothes and the weather; no shoes is neutral', () => {
  const clothes = { top: top(4), bottom: bottom(4) }
  expect(shoesFit({ ...clothes, shoes: shoes(4) }).score).toBeGreaterThan(shoesFit({ ...clothes, shoes: shoes(1) }).score)
  const cold = { feelsLike: 0, rain: false }
  const boots = shoes(2, { warmth: 5 })
  const sandals = shoes(2, { warmth: 1 })
  expect(shoesFit({ top: top(2), bottom: bottom(2), shoes: boots }, undefined, cold).score).toBeGreaterThan(
    shoesFit({ top: top(2), bottom: bottom(2), shoes: sandals }, undefined, cold).score,
  )
  expect(shoesFit(clothes).score).toBe(1)
})

test('warmth: the average warmth should match the felt temperature; without weather it is neutral', () => {
  const warm = { top: item('t', 'pullover', { warmth: 4 }), bottom: item('b', 'jeans', { warmth: 4 }) }
  const light = { top: item('t', 'top', { warmth: 1 }), bottom: item('b', 'rock', { warmth: 2 }) }
  const cold = { feelsLike: 6, rain: false }
  expect(warmthFit(warm, cold).score).toBe(1)
  expect(warmthFit(warm, cold).reason).toBe('passt zu 6 °C')
  expect(warmthFit(light, cold).score).toBeLessThan(0.5)
  expect(warmthFit(warm).score).toBe(0.5)
})

test('style: shared styles across the pieces score higher and name the style', () => {
  const same = styleCoherence({ top: top(2, { styles: ['casual'] }), bottom: bottom(2, { styles: ['casual', 'sportlich'] }), shoes: shoes(2, { styles: ['casual'] }) })
  const mixed = styleCoherence({ top: top(2, { styles: ['elegant'] }), bottom: bottom(2, { styles: ['sportlich'] }) })
  expect(same.score).toBeGreaterThan(mixed.score)
  expect(same.reason).toBe('durchgehend casual')
  expect(mixed.score).toBe(0)
  expect(styleCoherence({ onepiece: item('d', 'kleid', { styles: [] }) }).score).toBe(1)
})
