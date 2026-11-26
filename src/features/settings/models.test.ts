import { expect, test } from 'vitest'
import type { ModelInfo } from '../../services/openrouter/client'
import { myModelIds, ROLES, searchModels } from './models'

const m = (id: string, caps: Partial<ModelInfo> = {}): ModelInfo => ({
  id,
  name: id,
  promptPrice: 0,
  completionPrice: 0,
  vision: false,
  structured: false,
  imageOutput: false,
  ...caps,
})

const list = [
  m('openai/gpt-x', { structured: true }),
  m('google/gemini-flash', { structured: true, vision: true }),
  m('google/gemini-image', { imageOutput: true }),
  m('some/plain-text'), // can do nothing for us
]

test('image models are offered for the try-on only', () => {
  const img = m('g/img', { imageOutput: true, structured: true, vision: true })
  expect(ROLES.filter((r) => r.fits(img)).map((r) => r.role)).toEqual(['image'])
})

test('search matches every word in id or name, skips useless models, prefix hits first', () => {
  expect(searchModels(list, 'gemini').map((x) => x.id)).toEqual(['google/gemini-flash', 'google/gemini-image'])
  expect(searchModels(list, 'google image').map((x) => x.id)).toEqual(['google/gemini-image'])
  expect(searchModels(list, 'plain')).toEqual([])
  expect(searchModels(list, '  ')).toEqual([])
  expect(searchModels([m('x/openai-mirror', { structured: true }), ...list], 'openai')[0]!.id).toBe('openai/gpt-x')
})

test('my list: models in use first, then added ones, without duplicates', () => {
  expect(myModelIds({ classify: 'a', chat: 'b', analyze: 'e', image: 'c' }, ['b', 'd'])).toEqual(['a', 'b', 'e', 'c', 'd'])
})
