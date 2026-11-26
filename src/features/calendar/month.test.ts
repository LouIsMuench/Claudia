import { expect, test } from 'vitest'
import { monthGrid } from './month'

test('month grid starts on Monday and has every day', () => {
  // 1 December 2026 is a Tuesday
  const dec = monthGrid(2026, 11)
  expect(dec.slice(0, 2)).toEqual([undefined, '2026-12-01'])
  expect(dec.at(-1)).toBe('2026-12-31')
  expect(dec.filter(Boolean)).toHaveLength(31)
  // 1 February 2027 is a Monday, no padding
  expect(monthGrid(2027, 1)[0]).toBe('2027-02-01')
  expect(monthGrid(2028, 1).at(-1)).toBe('2028-02-29')
})
