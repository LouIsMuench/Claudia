import { expect, test } from 'vitest'
import { fitWithin } from './geometry'

test('fitWithin scales the longer edge down to max and keeps the ratio', () => {
  expect(fitWithin({ width: 4000, height: 3000 }, 1600)).toEqual({ width: 1600, height: 1200 })
  expect(fitWithin({ width: 3000, height: 4000 }, 1600)).toEqual({ width: 1200, height: 1600 })
})

test('fitWithin never upscales', () => {
  expect(fitWithin({ width: 800, height: 600 }, 1600)).toEqual({ width: 800, height: 600 })
})
