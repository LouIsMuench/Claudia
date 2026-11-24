import { expect, test } from 'vitest'
import { localDay } from './date'

test('localDay uses the local calendar day, zero-padded', () => {
  expect(localDay(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05')
  expect(localDay(new Date(2026, 10, 24, 0, 1).getTime())).toBe('2026-11-24')
})
