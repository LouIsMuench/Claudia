import { expect, test } from 'vitest'
import { CATEGORIES, DEFAULT_OCCASIONS, PATTERNS } from '../types/domain'
import { classificationPrompt, classificationSchema, CUT_MAX, validateDraft } from './classification'

const ids = DEFAULT_OCCASIONS.map((o) => o.id)

test('schema uses the app enums and is strict', () => {
  const s = classificationSchema(DEFAULT_OCCASIONS)
  expect(s.properties.category.enum).toEqual(CATEGORIES)
  expect(s.properties.pattern.enum).toEqual(PATTERNS)
  expect(s.properties.occasions.items.enum).toEqual(ids)
  expect(s.additionalProperties).toBe(false)
  expect([...s.required].sort()).toEqual(Object.keys(s.properties).sort())
  expect(s.properties.colors.items.additionalProperties).toBe(false)
})

test('validateDraft keeps a good answer and derives the slot', () => {
  const draft = validateDraft(
    {
      category: 'hoodie',
      colors: [
        { hex: '#1F2A44', name: 'navy', share: 3 },
        { hex: '#ffffff', name: 'weiß', share: 1 },
      ],
      pattern: 'logo',
      material: 'Baumwolle',
      cut: '  oversized, hüftlang, Kapuze ',
      styles: ['casual', 'cozy'],
      occasions: ['alltag', 'zuhause'],
      seasons: ['herbst', 'winter'],
      warmth: 4,
      formality: 1,
      weatherSensitive: false,
      beltLoops: true,
      brand: '',
    },
    ids,
  )
  expect(draft).toEqual({
    slot: 'top',
    category: 'hoodie',
    colors: [
      { hex: '#1f2a44', name: 'navy', share: 0.75 },
      { hex: '#ffffff', name: 'weiß', share: 0.25 },
    ],
    pattern: 'logo',
    material: 'Baumwolle',
    cut: 'oversized, hüftlang, Kapuze',
    styles: ['casual', 'cozy'],
    occasions: ['alltag', 'zuhause'],
    seasons: ['herbst', 'winter'],
    warmth: 4,
    formality: 1,
    weatherSensitive: false,
    beltLoops: false, // a hoodie has no belt loops, whatever the model says
    brand: undefined,
  })
})

test('validateDraft drops unknown values and clamps levels', () => {
  const draft = validateDraft(
    {
      category: 'sneaker',
      colors: [{ hex: 'red', name: 'rot', share: 1 }, 'x'],
      pattern: 'paisley',
      styles: ['casual', 'punk', 'casual'],
      occasions: ['alltag', 'mars'],
      seasons: ['sommer', 'monsun'],
      warmth: 9,
      formality: 0,
    },
    ids,
  )
  expect(draft).toMatchObject({
    slot: 'shoes',
    colors: [],
    pattern: 'sonstiges',
    styles: ['casual'],
    occasions: ['alltag'],
    seasons: ['sommer'],
    warmth: 5,
    formality: 1,
    weatherSensitive: false,
  })
})

test('validateDraft keeps belt loops on bottoms', () => {
  expect(validateDraft({ category: 'jeans', beltLoops: true }, ids).beltLoops).toBe(true)
  expect(validateDraft({ category: 'leggings', beltLoops: false }, ids).beltLoops).toBe(false)
})

test('validateDraft shortens a long cut description and drops an empty one', () => {
  expect(validateDraft({ category: 'bluse', cut: 'x'.repeat(200) }, ids).cut).toHaveLength(CUT_MAX)
  expect(validateDraft({ category: 'bluse', cut: '  ' }, ids).cut).toBeUndefined()
  expect(validateDraft({ category: 'bluse', cut: 42 }, ids).cut).toBeUndefined()
})

test('validateDraft rejects an unknown category', () => {
  expect(() => validateDraft({ category: 'cape' }, ids)).toThrow(/nicht sicher erkennen/)
  expect(() => validateDraft('nope', ids)).toThrow(/nicht sicher erkennen/)
})

test('the prompt for an unprocessed photo asks to ignore background, people and tags', () => {
  const occ = [{ id: 'alltag', label: 'Alltag' }]
  expect(classificationPrompt(occ)).toContain('cut out on white')
  expect(classificationPrompt(occ, 'photo')).toMatch(/unprocessed.*ignore background, people, price tags/)
  expect(classificationPrompt(occ, 'photo')).not.toContain('cut out on white')
})

