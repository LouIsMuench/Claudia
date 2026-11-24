import { expect, test } from 'vitest'
import { colorHarmony, isNeutral } from './color'
import { hex, item } from './testItems'

const top = (h: string) => item('top', 'top', { colors: hex(h) })
const bottom = (h: string) => item('bottom', 'hose', { colors: hex(h) })
const shoes = (h: string) => item('shoes', 'sneaker', { colors: hex(h) })

test('black, white, grey, beige, denim and navy are neutral; red and royal blue are not', () => {
  for (const h of ['#111111', '#f7f7f5', '#9a9a9a', '#d9c7a7', '#4a6a8f', '#1f2a44']) expect({ h, neutral: isNeutral(h) }).toEqual({ h, neutral: true })
  for (const h of ['#c8312f', '#3767b0', '#4f8a4b']) expect({ h, neutral: isNeutral(h) }).toEqual({ h, neutral: false })
})

test('all neutral is safe; neutral plus one accent colour is best', () => {
  const neutral = colorHarmony({ top: top('#111111'), bottom: bottom('#4a6a8f'), shoes: shoes('#f7f7f5') })
  const accent = colorHarmony({ top: top('#c8312f'), bottom: bottom('#4a6a8f'), shoes: shoes('#f7f7f5') })
  expect(accent.score).toBe(1)
  expect(accent.reason).toBe('Neutral + Akzentfarbe')
  expect(neutral.score).toBeGreaterThan(0.6)
  expect(neutral.score).toBeLessThan(accent.score)
})

test('two accents: close hues or opposite hues work, slightly off does not', () => {
  const analog = colorHarmony({ top: top('#c8312f'), bottom: bottom('#d9622b') }) // red + rust, ~15°
  const complementary = colorHarmony({ top: top('#3767b0'), bottom: bottom('#ec8a2f') }) // blue + orange, ~185°
  const off = colorHarmony({ top: top('#c8312f'), bottom: bottom('#d9b52b') }) // red + mustard, ~48°
  expect(analog.score).toBe(1)
  expect(complementary.score).toBeGreaterThan(0.8)
  expect(complementary.reason).toBe('Komplementärfarben')
  expect(off.score).toBeLessThan(0.5)
  expect(off.reason).toBeUndefined()
})

test('shoes count, items without colours are ignored', () => {
  expect(colorHarmony({ top: top('#c8312f'), bottom: bottom('#111111'), shoes: shoes('#d9b52b') }).score).toBeLessThan(0.5)
  expect(colorHarmony({ top: item('x', 'top', { colors: [] }), bottom: bottom('#c8312f') }).score).toBe(1)
})
