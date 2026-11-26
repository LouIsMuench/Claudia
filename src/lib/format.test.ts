import { expect, test } from 'vitest'
import { addDays, daysFromTo, formatNumber, localDay } from './format'

test('localDay uses the local calendar day, zero-padded', () => {
  expect(localDay(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05')
  expect(localDay(new Date(2026, 10, 24, 0, 1).getTime())).toBe('2026-11-24')
})

test('formatNumber uses a German decimal comma', () => {
  expect(formatNumber(0.035)).toBe('0,04')
  expect(formatNumber(12)).toBe('12,00')
})

test('newId works without crypto.randomUUID (plain http in the WLAN is not a secure context)', async () => {
  const { newId } = await import('./id')
  const original = crypto.randomUUID
  Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true })
  try {
    const a = newId()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(newId()).not.toBe(a)
  } finally {
    Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true })
  }
})

test('addDays and daysFromTo cross month, year and daylight-saving edges', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2027-03-28', 1)).toBe('2027-03-29')
  expect(addDays('2026-03-01', -365)).toBe('2025-03-01')
  expect(daysFromTo('2026-12-30', '2027-01-02', 30)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  expect(daysFromTo('2026-12-01', '2027-12-01', 30)).toHaveLength(30)
  expect(daysFromTo('2026-12-02', '2026-12-01', 30)).toEqual([])
})
