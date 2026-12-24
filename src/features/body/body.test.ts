import { expect, test } from 'vitest'
import { bodyPromptLine, sanitizeBody } from './body'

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

test('measurements are kept in range and typos dropped', () => {
  const body = { heightCm: 168, bustCm: 92, waistCm: 74, hipCm: 100, insideLegCm: 78, updatedAt: 5 }
  expect(sanitizeBody(body, 2026)).toEqual(body)
  // 7400 is a slipped digit, 74.5 is not a whole cm: both go, the rest stays
  expect(sanitizeBody({ bustCm: 92, waistCm: 7400, hipCm: 74.5, updatedAt: 1 }, 2026)).toEqual({ bustCm: 92, updatedAt: 1 })
})

test('the try-on line names only the measurements she gave, and never judges', () => {
  expect(bodyPromptLine(undefined)).toBe('')
  expect(bodyPromptLine({ updatedAt: 0 })).toBe('')
  const line = bodyPromptLine({ heightCm: 168, insideLegCm: 78, updatedAt: 0 })
  expect(line).toContain('height 168 cm')
  expect(line).toContain('inside leg length 78 cm')
  expect(line).not.toContain('bust')
  expect(line).toContain('Do not slim')
})
