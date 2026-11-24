import { afterEach, expect, test, vi } from 'vitest'
import { OfflineError } from '../../lib/errors'
import { ApiError, chatJson, keyInfo, parseModels } from './client'

afterEach(() => vi.unstubAllGlobals())

const respond = (status: number, body: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })))

test('chatJson sends strict json_schema and returns parsed content and cost', async () => {
  respond(200, { choices: [{ message: { content: '{"a":1}' } }], usage: { cost: 0.0004 } })
  const res = await chatJson('k', { model: 'm/x', messages: [], schemaName: 's', schema: { type: 'object' } })
  expect(res).toEqual({ json: { a: 1 }, cost: 0.0004 })
  const [url, init] = vi.mocked(fetch).mock.calls[0]!
  expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
  const sent = JSON.parse(String(init!.body))
  expect(sent.response_format).toEqual({ type: 'json_schema', json_schema: { name: 's', strict: true, schema: { type: 'object' } } })
  expect(sent.provider).toEqual({ require_parameters: true })
  expect(new Headers(init!.headers).get('Authorization')).toBe('Bearer k')
})

test('errors become German ApiErrors, also inside a 200 response', async () => {
  respond(401, { error: { code: 401, message: 'User not found.' } })
  await expect(keyInfo('bad')).rejects.toMatchObject({ status: 401, message: expect.stringContaining('API-Key') })
  respond(200, { error: { code: 502, message: 'down' } })
  await expect(chatJson('k', { model: 'm', messages: [], schemaName: 's', schema: {} })).rejects.toBeInstanceOf(ApiError)
})

test('a failed fetch is an OfflineError', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
  await expect(keyInfo('k')).rejects.toBeInstanceOf(OfflineError)
})

test('parseModels reads prices and capabilities and skips junk', () => {
  const models = parseModels({
    data: [
      {
        id: 'a/b',
        name: 'B',
        pricing: { prompt: '0.0000001', completion: '0.0000005' },
        architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
        supported_parameters: ['structured_outputs'],
      },
      { name: 'no id' },
      'junk',
    ],
  })
  expect(models).toEqual([
    { id: 'a/b', name: 'B', promptPrice: 1e-7, completionPrice: 5e-7, vision: true, structured: true, imageOutput: false },
  ])
})
