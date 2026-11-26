import { expect, test } from 'vitest'
import { colorFamily, hexToLab } from './colors'

test.each([
  ['#000000', 'schwarz'],
  ['#1a1a1a', 'schwarz'],
  ['#ffffff', 'weiss'],
  ['#f5f3ee', 'weiss'],
  ['#808080', 'grau'],
  ['#d8c3a5', 'beige'],
  ['#6b4226', 'braun'],
  ['#c0392b', 'rot'],
  ['#f4a6c0', 'rosa'],
  ['#e67e22', 'orange'],
  ['#f1c40f', 'gelb'],
  ['#2e7d32', 'gruen'],
  ['#1f2a44', 'blau'], // navy
  ['#33507a', 'blau'], // denim
  ['#7d3c98', 'lila'],
  ['#d63384', 'rosa'], // magenta-pink
])('%s is %s', (hex, family) => {
  expect(colorFamily(hex)).toBe(family)
})

test('hexToLab matches reference values (white, black, sRGB red)', () => {
  const round = (v: number[]) => v.map((x) => Math.round(x) + 0) // +0 turns -0 into 0
  expect(round(hexToLab('#ffffff'))).toEqual([100, 0, 0])
  expect(round(hexToLab('#000000'))).toEqual([0, 0, 0])
  expect(round(hexToLab('#ff0000'))).toEqual([53, 80, 67])
})
