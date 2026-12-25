import { expect, test } from 'vitest'
import { alphaBox, fitWithin, withMargin } from './geometry'

test('fitWithin scales the longer edge down to max and keeps the ratio', () => {
  expect(fitWithin({ width: 4000, height: 3000 }, 1600)).toEqual({ width: 1600, height: 1200 })
  expect(fitWithin({ width: 3000, height: 4000 }, 1600)).toEqual({ width: 1200, height: 1600 })
})

test('fitWithin never upscales', () => {
  expect(fitWithin({ width: 800, height: 600 }, 1600)).toEqual({ width: 800, height: 600 })
})

function rgba(size: { width: number; height: number }, opaque: [number, number][]) {
  const data = new Uint8ClampedArray(size.width * size.height * 4)
  for (const [x, y] of opaque) data[(y * size.width + x) * 4 + 3] = 255
  return data
}

test('alphaBox finds the opaque region', () => {
  const size = { width: 10, height: 8 }
  expect(alphaBox(rgba(size, [[2, 3], [6, 5]]), size)).toEqual({ x: 2, y: 3, width: 5, height: 3 })
})

test('alphaBox ignores faint alpha noise below the threshold', () => {
  const size = { width: 4, height: 4 }
  const data = rgba(size, [[1, 1]])
  data[(3 * 4 + 3) * 4 + 3] = 10
  expect(alphaBox(data, size)).toEqual({ x: 1, y: 1, width: 1, height: 1 })
})

test('alphaBox ignores a faint smudge of background, as measured on the test photos (alpha up to 49)', () => {
  const size = { width: 10, height: 4 }
  const data = rgba(size, [[7, 1], [8, 2]])
  data[(3 * 10 + 0) * 4 + 3] = 49
  expect(alphaBox(data, size)).toEqual({ x: 7, y: 1, width: 2, height: 2 })
})

test('alphaBox falls back to the full image when nothing is opaque', () => {
  const size = { width: 5, height: 4 }
  expect(alphaBox(rgba(size, []), size)).toEqual({ x: 0, y: 0, width: 5, height: 4 })
})

test('withMargin grows the box and clamps it to the image', () => {
  const size = { width: 100, height: 100 }
  expect(withMargin({ x: 40, y: 40, width: 20, height: 50 }, size, 0.1)).toEqual({ x: 35, y: 35, width: 30, height: 60 })
  expect(withMargin({ x: 0, y: 2, width: 100, height: 50 }, size, 0.1)).toEqual({ x: 0, y: 0, width: 100, height: 62 })
})
