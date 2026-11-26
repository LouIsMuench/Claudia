// Asking Claudia: structured answer (text + outfits as item IDs), validated against the catalog (SPEC 7.1).
import { rolesOf } from '../../engine/filters'
import { chatJson, type ChatMessage as ApiMessage } from '../../services/openrouter/client'
import type { ChatMessage, Id, Item, OutfitItems, ProposedChange } from '../../types/domain'
import { changesSchema, validateChanges } from '../memory/changes'
import { chatNotesBlock, type Note } from '../memory/notes'
import systemPrompt from './systemPrompt.md?raw'

export { systemPrompt }

/** How many earlier messages go along as conversation memory. */
const HISTORY_MESSAGES = 8

// Only plain types: no optional or nullable fields, so every strict-mode provider accepts it.
export const answerSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'outfits', 'changes'],
  properties: {
    text: { type: 'string', description: 'Claudias Antwort, 2–4 Sätze, Deutsch' },
    outfits: {
      type: 'array',
      description: 'Höchstens 3 Outfits; leer, wenn die Frage keins braucht',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['ids'],
        properties: { ids: { type: 'array', items: { type: 'string' }, description: 'IDs aus "teile"' } },
      },
    },
    changes: changesSchema,
  },
} as const

export interface Answer {
  text: string
  outfits: OutfitItems[]
  changes: ProposedChange[]
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** One outfit from model IDs: unknown or inactive IDs are dropped, the first item per slot wins; undefined if it is not wearable. */
export function toOutfit(ids: unknown, catalog: ReadonlyMap<Id, Item>): OutfitItems | undefined {
  const o: OutfitItems = {}
  for (const id of Array.isArray(ids) ? ids : []) {
    const item = typeof id === 'string' ? catalog.get(id) : undefined
    if (!item || item.status !== 'active') continue
    if (item.category === 'guertel') o.belt ??= item.id
    else if (item.slot === 'accessory') o.accessories = [...new Set([...(o.accessories ?? []), item.id])]
    else o[item.slot] ??= item.id
  }
  // a zip hoodie without anything under it is the top, not a layer
  const layer = o.layer ? catalog.get(o.layer) : undefined
  if (!o.top && !o.onepiece && layer && rolesOf(layer).includes('top')) {
    o.top = layer.id
    delete o.layer
  }
  if (o.onepiece) {
    delete o.top
    delete o.bottom
  }
  // a belt needs trousers or a skirt with belt loops
  if (o.belt && !(o.bottom && catalog.get(o.bottom)?.beltLoops)) delete o.belt
  return o.onepiece || (o.top && o.bottom) ? o : undefined
}

export function validateAnswer(json: unknown, items: Item[]): Answer {
  const catalog = new Map(items.map((i) => [i.id, i]))
  const text = isObj(json) && typeof json.text === 'string' ? json.text.trim() : ''
  const outfits = (isObj(json) && Array.isArray(json.outfits) ? json.outfits : [])
    .map((o) => toOutfit(isObj(o) ? o.ids : undefined, catalog))
    .filter((o): o is OutfitItems => !!o)
    .slice(0, 3)
  const changes = validateChanges(isObj(json) ? json.changes : undefined)
  if (!text && !outfits.length) throw new Error('Claudia hat gerade keine Antwort hinbekommen. Frag noch einmal.')
  return { text, outfits, changes }
}

/** The conversation for the API: fixed system prompt (+ her notes), earlier turns, then the context and the new question. */
export function buildMessages(context: string, history: ChatMessage[], question: string, notes: Note[] = []): ApiMessage[] {
  return [
    { role: 'system', content: systemPrompt + chatNotesBlock(notes) },
    ...history.slice(-HISTORY_MESSAGES).map((m): ApiMessage => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text })),
    { role: 'user', content: `Kontext:\n${context}\n\nFrage: ${question}` },
  ]
}

export async function askClaudia(
  key: string,
  model: string,
  opts: { context: string; history: ChatMessage[]; question: string; items: Item[]; notes?: Note[] },
): Promise<Answer & { cost?: number }> {
  const { json, cost } = await chatJson(key, {
    model,
    messages: buildMessages(opts.context, opts.history, opts.question, opts.notes),
    schemaName: 'claudia_answer',
    schema: answerSchema,
    // reasoning models spend part of the budget on hidden thinking (~600 tokens seen live); 800 cut answers off
    maxTokens: 2500,
  })
  return { ...validateAnswer(json, opts.items), cost }
}
