import { expect, test } from 'vitest'
import { trendMessages } from './trends'

test('the search request names month, season and region and nothing about her', () => {
  const msgs = trendMessages(new Date(2026, 10, 26, 12).getTime())
  const ask = String(msgs.at(-1)!.content)
  expect(ask).toContain('November 2026')
  expect(ask).toContain('Herbst')
  expect(ask).toContain('Deutschland')
  expect(JSON.stringify(msgs)).not.toMatch(/Kontext|profil|figur|groesse/i)
})
