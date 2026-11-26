import { expect, test } from 'vitest'
import { PROFILE_FIELDS } from '../../types/domain'
import { profileSchema, validateProfile } from './analysis'

const answer = { undertone: 'kuehl', skin: 'hell', contrast: 'hoch', hair: 'dunkelbraun', eyes: 'blau', colorType: 'winter', analysis: '  Dein Unterton ist kühl … ' }

test('schema asks for every feature from the enums plus the detailed text, nothing else', () => {
  expect(profileSchema.required).toEqual([...Object.keys(PROFILE_FIELDS), 'analysis'])
  expect((profileSchema.properties as Record<string, unknown>).colorType).toEqual({ type: 'string', enum: PROFILE_FIELDS.colorType })
  expect(profileSchema.additionalProperties).toBe(false)
})

test('validateProfile keeps known values and the trimmed text', () => {
  expect(validateProfile(answer)).toEqual({
    features: { undertone: 'kuehl', skin: 'hell', contrast: 'hoch', hair: 'dunkelbraun', eyes: 'blau', colorType: 'winter' },
    analysis: 'Dein Unterton ist kühl …',
  })
})

test('an unknown or missing value gives no suggestion', () => {
  expect(() => validateProfile({ ...answer, colorType: 'tief-winter' })).toThrow(/selbst ein/)
  expect(() => validateProfile({ ...answer, eyes: undefined })).toThrow(/selbst ein/)
  expect(() => validateProfile('nope')).toThrow(/selbst ein/)
})
