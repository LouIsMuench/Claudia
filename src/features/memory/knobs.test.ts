import { expect, test } from 'vitest'
import { TUNING } from '../../engine/weights'
import { applyStep, changedKnobs, knobText } from './knobs'

test('steps go up and down within the bounds, back to default removes the knob', () => {
  const up = applyStep({}, 'hoodie', 'mehr')
  expect(up).toEqual({ hoodie: TUNING.step })
  expect(applyStep(up, 'hoodie', 'weniger')).toEqual({})
  let t = {}
  for (let i = 0; i < 10; i++) t = applyStep(t, 'color', 'mehr')
  expect(t).toEqual({ color: TUNING.max })
  expect(applyStep({ color: 2, style: 0.5 }, 'color', 'standard')).toEqual({ style: 0.5 })
})

test('plain German without numbers', () => {
  expect(knobText('hoodie', TUNING.step)).toBe('Hoodies: kommen öfter')
  expect(knobText('color', 1 / TUNING.step ** 2)).toBe('Farben, die zusammenpassen: viel weniger wichtig')
  expect(knobText('variety', TUNING.step)).toBe('Abwechslung im Stapel: mehr')
  expect(knobText('suits', 3)).not.toMatch(/\d/)
})

test('changed knobs in fixed order, junk ignored', () => {
  expect(changedKnobs({ variety: 2, color: 0.5, nope: 3 }).map(([k]) => k)).toEqual(['color', 'variety'])
})
