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
  } catch {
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

export type ContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string | ContentPart[] }

/**
 * Chat completion with strict structured output. Returns the parsed JSON (still unknown: validate it!)
 * and the cost in USD if reported.
 */
export async function chatJson(
  key: string,
  opts: { model: string; messages: ChatMessage[]; schemaName: string; schema: object; maxTokens?: number },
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
  const cost = typeof usage.cost === 'number' ? usage.cost : undefined
  let json: unknown
  try {
    json = JSON.parse(String(content))
  } catch {
    throw new ApiError('Die Antwort des Modells war unvollständig. Versuch es noch einmal oder wähle ein anderes Modell.', 502)
  }
  return { json, cost }
}
