import { expect, test } from 'vitest'
import { sanitizeStyle, WORDS_MAX } from './style'

test('known values stay, in the app order, without duplicates', () => {
  expect(sanitizeStyle({ likes: ['cozy', 'casual', 'cozy'], avoid: ['rollkragen'], words: '  schlicht ', updatedAt: 3 })).toEqual({
    likes: ['casual', 'cozy'],
    avoid: ['rollkragen'],
    words: 'schlicht',
    updatedAt: 3,
  })
})

test('unknown values from a foreign backup are dropped, long words shortened', () => {
  const s = sanitizeStyle({ likes: ['punk'], avoid: ['socken', 'eng'], words: 'x'.repeat(500) })
  expect(s).toMatchObject({ likes: [], avoid: ['eng'], updatedAt: 0 })
  expect(s?.words).toHaveLength(WORDS_MAX)
})

test('an empty profile is no profile', () => {
  expect(sanitizeStyle({ likes: [], avoid: [], words: ' ' })).toBeUndefined()
  expect(sanitizeStyle(null)).toBeUndefined()
  expect(sanitizeStyle({ likes: 'casual' })).toBeUndefined()
})
