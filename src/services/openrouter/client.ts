import { OfflineError } from '../../lib/errors'

// OpenRouter REST API, called directly from the browser (CORS verified 2026-11-24).
// Docs read 2026-11-24: usage.cost is returned by default; errors are { error: { code, message, metadata? } },
// possibly inside a 200 response.

const API = 'https://openrouter.ai/api/v1'

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function germanMessage(status: number, metadata: unknown): string {
  if (status === 401) return 'OpenRouter erkennt deinen API-Key nicht. Prüf ihn unter Mehr → Einstellungen.'
  if (status === 402 || (status === 403 && isObj(metadata) && String(metadata.limit_source).includes('limit')))
    return 'Dein OpenRouter-Guthaben oder das Limit deines Keys ist aufgebraucht. Lade auf openrouter.ai Guthaben auf oder erhöhe das Limit.'
  if (status === 429) return 'OpenRouter bremst gerade (zu viele Anfragen). Versuch es in einer Minute noch einmal.'
  if (status >= 500 || status === 408) return 'Das Modell ist gerade nicht erreichbar. Versuch es gleich noch einmal oder wähle in den Einstellungen ein anderes.'
  return `OpenRouter hat die Anfrage abgelehnt (Fehler ${status}). Versuch es noch einmal.`
}

async function request(path: string, init: RequestInit & { key?: string } = {}): Promise<unknown> {
  const headers = new Headers(init.headers)
  if (init.key) headers.set('Authorization', `Bearer ${init.key}`)
  if (init.body) headers.set('Content-Type', 'application/json')
  headers.set('X-OpenRouter-Title', 'Claudia')
  let res: Response
  try {
    res = await fetch(API + path, { ...init, headers })
  } catch (e) {
    // cancelled or timed out by the caller: not a network problem
    if (init.signal?.aborted) throw init.signal.reason ?? e
    throw new OfflineError('Keine Internetverbindung. Ich mache weiter, sobald du wieder online bist.')
  }
  const body: unknown = await res.json().catch(() => undefined)
  const err = isObj(body) && isObj(body.error) ? body.error : undefined
  if (!res.ok || err) {
    const status = !res.ok ? res.status : typeof err?.code === 'number' ? err.code : 500
    throw new ApiError(germanMessage(status, err?.metadata), status)
  }
  return body
}

export interface KeyInfo {
  /** USD, null = no limit set */
  limitRemaining: number | null
  usage: number
  isFreeTier: boolean
}

/** Validates a key (GET /key). Throws ApiError(401) for an unknown key. */
export async function keyInfo(key: string): Promise<KeyInfo> {
  const body = await request('/key', { key })
  const d = isObj(body) && isObj(body.data) ? body.data : {}
  return {
    limitRemaining: typeof d.limit_remaining === 'number' ? d.limit_remaining : null,
    usage: typeof d.usage === 'number' ? d.usage : 0,
    isFreeTier: d.is_free_tier === true,
  }
}

export interface ModelInfo {
  id: string
  name: string
  /** USD per token */
  promptPrice: number
  completionPrice: number
  vision: boolean
  structured: boolean
  imageOutput: boolean
}

export function parseModels(body: unknown): ModelInfo[] {
  const data = isObj(body) && Array.isArray(body.data) ? body.data : []
  return data.filter(isObj).flatMap((m) => {
    if (typeof m.id !== 'string') return []
    const pricing = isObj(m.pricing) ? m.pricing : {}
    const arch = isObj(m.architecture) ? m.architecture : {}
    const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : [])
    return [
      {
        id: m.id,
        name: typeof m.name === 'string' ? m.name : m.id,
        promptPrice: Number(pricing.prompt) || 0,
        completionPrice: Number(pricing.completion) || 0,
        vision: list(arch.input_modalities).includes('image'),
        structured: list(m.supported_parameters).includes('structured_outputs'),
        imageOutput: list(arch.output_modalities).includes('image'),
      },
    ]
  })
}

/** All models incl. image output (public endpoint, no key needed). */
export async function listModels(): Promise<ModelInfo[]> {
  return parseModels(await request('/models?output_modalities=all'))
}

/**
 * Called the moment OpenRouter reports a cost, before anything that could still fail.
 * A call she paid for has to reach the monthly counter even when its answer turns out unusable.
 */
export type OnCost = (usd: number) => Promise<void>

const reportCost = async (usage: Record<string, unknown>, onCost: OnCost | undefined): Promise<number | undefined> => {
  const cost = typeof usage.cost === 'number' ? usage.cost : undefined
  if (cost) await onCost?.(cost)
  return cost
}

export type ContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string | ContentPart[] }

/**
 * Chat completion with strict structured output. Returns the parsed JSON (still unknown: validate it!)
 * and the cost in USD if reported.
 */
export async function chatJson(
  key: string,
  opts: { model: string; messages: ChatMessage[]; schemaName: string; schema: object; maxTokens?: number; onCost?: OnCost },
): Promise<{ json: unknown; cost?: number }> {
  const body = await request('/chat/completions', {
    key,
    method: 'POST',
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      max_tokens: opts.maxTokens ?? 1500,
      response_format: { type: 'json_schema', json_schema: { name: opts.schemaName, strict: true, schema: opts.schema } },
      provider: { require_parameters: true },
    }),
  })
  const choice = isObj(body) && Array.isArray(body.choices) && isObj(body.choices[0]) ? body.choices[0] : {}
  const content = isObj(choice.message) ? choice.message.content : undefined
  const usage = isObj(body) && isObj(body.usage) ? body.usage : {}
  const cost = await reportCost(usage, opts.onCost)
  let json: unknown
  try {
    json = JSON.parse(String(content))
  } catch {
    throw new ApiError('Die Antwort des Modells war unvollständig. Versuch es noch einmal oder wähle ein anderes Modell.', 502)
  }
  return { json, cost }
}

export type Source = { url: string; title: string }

/** `url_citation` annotations of a message as unique http(s) links (docs read 2026-11-26, SPEC 0 Phase 8.8). */
export function parseCitations(message: unknown, max = 5): Source[] {
  const out: Source[] = []
  for (const a of isObj(message) && Array.isArray(message.annotations) ? message.annotations : []) {
    const c = isObj(a) && a.type === 'url_citation' && isObj(a.url_citation) ? a.url_citation : undefined
    const url = typeof c?.url === 'string' ? c.url.trim() : ''
    if (!/^https?:\/\//i.test(url) || out.some((s) => s.url === url)) continue
    // the regex lets 'https://' through, and new URL() throws on it; URL.parse is too new for older WebViews
    let host: string
    try {
      host = new URL(url).hostname
    } catch {
      continue
    }
    if (!host) continue
    const title = typeof c?.title === 'string' && c.title.trim() ? c.title.trim().slice(0, 100) : host
    out.push({ url, title })
    if (out.length === max) break
  }
  return out
}

/**
 * Plain-text chat completion with OpenRouter's web search server tool (Exa pinned, so the price per search is known).
 * Kept apart from the structured chat call: search together with strict json_schema is undocumented.
 */
export async function chatWithWebSearch(
  key: string,
  opts: { model: string; messages: ChatMessage[]; maxResults: number; onCost?: OnCost },
): Promise<{ text: string; sources: Source[]; searches: number; cost?: number }> {
  const body = await request('/chat/completions', {
    key,
    method: 'POST',
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      max_tokens: 2500,
      tools: [{ type: 'openrouter:web_search', parameters: { engine: 'exa', max_results: opts.maxResults, max_total_results: opts.maxResults * 2 } }],
    }),
  })
  const choice = isObj(body) && Array.isArray(body.choices) && isObj(body.choices[0]) ? body.choices[0] : {}
  const message = isObj(choice.message) ? choice.message : {}
  const usage = isObj(body) && isObj(body.usage) ? body.usage : {}
  const details = isObj(usage.server_tool_use_details) ? usage.server_tool_use_details : {}
  const cost = await reportCost(usage, opts.onCost)
  return {
    text: typeof message.content === 'string' ? message.content.trim() : '',
    sources: parseCitations(message),
    searches: typeof details.web_search_requests === 'number' ? details.web_search_requests : 0,
    cost,
  }
}

export type ImagePrice = { billable: string; unit: string; usd: number; variant?: string }

/** Price list per provider endpoint of an image model (public, no key). Empty if the model is unknown. */
export async function imagePricing(model: string): Promise<ImagePrice[][]> {
  const body = await request(`/images/models/${model.split('/').map(encodeURIComponent).join('/')}/endpoints`)
  const eps = isObj(body) && Array.isArray(body.endpoints) ? body.endpoints : []
  return eps.filter(isObj).map((e) =>
    (Array.isArray(e.pricing) ? e.pricing : []).filter(isObj).flatMap((p) =>
      typeof p.cost_usd === 'number'
        ? [{ billable: String(p.billable), unit: String(p.unit), usd: p.cost_usd, ...(typeof p.variant === 'string' ? { variant: p.variant } : {}) }]
        : [],
    ),
  )
}

/**
 * Image generation via POST /images (docs read 2026-11-24) with reference images as data: URLs.
 * Always b64_json: a returned url would point at a storage host outside our CSP.
 */
export async function generateImage(
  key: string,
  opts: { model: string; prompt: string; references: string[]; aspectRatio?: string; signal?: AbortSignal; onCost?: OnCost },
): Promise<{ blob: Blob; cost?: number }> {
  const body = await request('/images', {
    key,
    method: 'POST',
    signal: opts.signal,
    body: JSON.stringify({
      model: opts.model,
      prompt: opts.prompt,
      n: 1,
      response_format: 'b64_json',
      ...(opts.aspectRatio ? { aspect_ratio: opts.aspectRatio } : {}),
      input_references: opts.references.map((url) => ({ type: 'image_url', image_url: { url } })),
    }),
  })
  const first = isObj(body) && Array.isArray(body.data) && isObj(body.data[0]) ? body.data[0] : {}
  const usage = isObj(body) && isObj(body.usage) ? body.usage : {}
  const cost = await reportCost(usage, opts.onCost)
  if (typeof first.b64_json !== 'string' || !first.b64_json)
    throw new ApiError('Das Modell hat kein Bild geliefert. Versuch es noch einmal oder wähle ein anderes Modell.', 502)
  // data: URLs cannot be fetched under our CSP (connect-src), so decode by hand
  const bytes = Uint8Array.from(atob(first.b64_json), (c) => c.charCodeAt(0))
  const type = typeof first.media_type === 'string' ? first.media_type : 'image/png'
  return { blob: new Blob([bytes], { type }), cost }
}
