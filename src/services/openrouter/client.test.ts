import { afterEach, expect, test, vi } from 'vitest'
import { OfflineError } from '../../lib/errors'
import { ApiError, chatJson, chatWithWebSearch, generateImage, imagePricing, keyInfo, parseCitations, parseModels } from './client'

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

test('chatWithWebSearch pins Exa, caps the results, sends no schema and reads text, links and search count', async () => {
  const cite = (url: string, title?: string) => ({ type: 'url_citation', url_citation: { url, title, start_index: 0, end_index: 1 } })
  respond(200, {
    choices: [{ message: { content: ' Trend 1 ', annotations: [cite('https://a.de/x', 'Vogue'), cite('https://a.de/x', 'doppelt'), cite('javascript:alert(1)'), cite('https://b.de/y')] } }],
    usage: { cost: 0.02, server_tool_use_details: { web_search_requests: 2 } },
  })
  const res = await chatWithWebSearch('k', { model: 'm/x', messages: [], maxResults: 5 })
  expect(res).toEqual({ text: 'Trend 1', sources: [{ url: 'https://a.de/x', title: 'Vogue' }, { url: 'https://b.de/y', title: 'b.de' }], searches: 2, cost: 0.02 })
  const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[0]![1]!.body))
  expect(sent.tools).toEqual([{ type: 'openrouter:web_search', parameters: { engine: 'exa', max_results: 5, max_total_results: 10 } }])
  expect(sent.response_format).toBeUndefined()
})

test('parseCitations ignores junk and stops at the limit', () => {
  expect(parseCitations(undefined)).toEqual([])
  expect(parseCitations({ annotations: ['x', { type: 'file' }] })).toEqual([])
  const many = { annotations: Array.from({ length: 9 }, (_, i) => ({ type: 'url_citation', url_citation: { url: `https://s${i}.de`, title: `T${i}` } })) }
  expect(parseCitations(many, 3)).toHaveLength(3)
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

test('generateImage sends references as b64_json request and decodes the image and cost', async () => {
  respond(200, { created: 1, data: [{ b64_json: btoa('\x89PNG'), media_type: 'image/png' }], usage: { cost: 0.039 } })
  const res = await generateImage('k', { model: 'g/img', prompt: 'p', references: ['data:image/jpeg;base64,AAA'], aspectRatio: '2:3' })
  expect(res.cost).toBe(0.039)
  expect(res.blob.type).toBe('image/png')
  expect([...new Uint8Array(await res.blob.arrayBuffer())]).toEqual([0x89, 0x50, 0x4e, 0x47])
  const [url, init] = vi.mocked(fetch).mock.calls[0]!
  expect(url).toBe('https://openrouter.ai/api/v1/images')
  expect(JSON.parse(String(init!.body))).toEqual({
    model: 'g/img',
    prompt: 'p',
    n: 1,
    response_format: 'b64_json',
    aspect_ratio: '2:3',
    input_references: [{ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAA' } }],
  })
})

test('generateImage without an image in the answer is an ApiError', async () => {
  respond(200, { data: [{ url: 'https://storage.example/x.png' }] })
  await expect(generateImage('k', { model: 'm', prompt: 'p', references: [] })).rejects.toBeInstanceOf(ApiError)
})

test('a cancelled or timed-out request keeps its abort reason instead of becoming OfflineError', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new DOMException('aborted', 'AbortError'))))
  const c = new AbortController()
  c.abort(new DOMException('timeout', 'TimeoutError'))
  await expect(generateImage('k', { model: 'm', prompt: 'p', references: [], signal: c.signal })).rejects.toMatchObject({ name: 'TimeoutError' })
})

test('imagePricing reads the price list per endpoint', async () => {
  respond(200, {
    id: 'a/b',
    endpoints: [{ provider_slug: 'x', pricing: [{ billable: 'output_image', unit: 'image', cost_usd: 0.02 }, { billable: 'input_image', unit: 'image', cost_usd: 0.008, variant: 'v' }, { junk: 1 }] }],
  })
  expect(await imagePricing('a/b')).toEqual([[{ billable: 'output_image', unit: 'image', usd: 0.02 }, { billable: 'input_image', unit: 'image', usd: 0.008, variant: 'v' }]])
  expect(vi.mocked(fetch).mock.calls[0]![0]).toBe('https://openrouter.ai/api/v1/images/models/a/b/endpoints')
})

test('a paid answer is counted before it can be rejected as unparseable', async () => {
  respond(200, { choices: [{ message: { content: 'not json' } }], usage: { cost: 0.004 } })
  const counted: number[] = []
  await expect(
    chatJson('k', { model: 'm', messages: [], schemaName: 's', schema: {}, onCost: async (usd) => void counted.push(usd) }),
  ).rejects.toBeInstanceOf(ApiError)
  expect(counted).toEqual([0.004])
})

test('a paid image is counted even when no image came back', async () => {
  respond(200, { data: [{ url: 'https://storage.example/x.png' }], usage: { cost: 0.039 } })
  const counted: number[] = []
  await expect(
    generateImage('k', { model: 'm', prompt: 'p', references: [], onCost: async (usd) => void counted.push(usd) }),
  ).rejects.toBeInstanceOf(ApiError)
  expect(counted).toEqual([0.039])
})

test('a paid web search is counted, and a citation URL without a host is skipped instead of throwing', async () => {
  respond(200, {
    choices: [{ message: { content: 'Trend', annotations: [{ type: 'url_citation', url_citation: { url: 'https://' } }] } }],
    usage: { cost: 0.02, server_tool_use_details: { web_search_requests: 1 } },
  })
  const counted: number[] = []
  const res = await chatWithWebSearch('k', { model: 'm', messages: [], maxResults: 5, onCost: async (usd) => void counted.push(usd) })
  expect(res.sources).toEqual([])
  expect(counted).toEqual([0.02])
})
