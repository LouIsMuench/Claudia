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
