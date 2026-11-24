import { expect, test } from 'vitest'
import { formatNumber, localDay } from './format'

test('localDay uses the local calendar day, zero-padded', () => {
  expect(localDay(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05')
  expect(localDay(new Date(2026, 10, 24, 0, 1).getTime())).toBe('2026-11-24')
})

test('formatNumber uses a German decimal comma', () => {
  expect(formatNumber(0.035)).toBe('0,04')
  expect(formatNumber(12)).toBe('12,00')
})
