import { expect, test } from 'vitest'
import { sanitizeBody } from './body'

test('a valid profile stays as it is', () => {
  const body = { heightCm: 168, birthYear: 1998, shape: 'birne', legs: 'lang', bust: 'mittel', updatedAt: 5 }
  expect(sanitizeBody(body, 2026)).toEqual(body)
})

test('invalid fields from a foreign backup are dropped, the rest stays', () => {
  expect(sanitizeBody({ heightCm: 400, birthYear: 2024, shape: 'stern', legs: 'lang', bust: 3, updatedAt: 'x' }, 2026)).toEqual({ legs: 'lang', updatedAt: 0 })
  expect(sanitizeBody({ heightCm: 167.5, birthYear: 1900 }, 2026)).toBeUndefined()
})

test('nothing usable is no profile', () => {
  expect(sanitizeBody(null, 2026)).toBeUndefined()
  expect(sanitizeBody('groß', 2026)).toBeUndefined()
  expect(sanitizeBody({ updatedAt: 1 }, 2026)).toBeUndefined()
})
