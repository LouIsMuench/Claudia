// Asking Claudia: structured answer (text + outfits as item IDs), validated against the catalog (SPEC 7.1).
import { rolesOf } from '../../engine/filters'
import { chatJson, type ChatMessage as ApiMessage, type OnCost } from '../../services/openrouter/client'
import type { ChatMessage, Id, Item, OutfitItems, ProposedChange, SearchSuggestion } from '../../types/domain'
import { changesSchema, validateChanges } from '../memory/changes'
import { chatNotesBlock, type Note } from '../memory/notes'
import systemPrompt from './systemPrompt.md?raw'

export { systemPrompt }

/** How many earlier messages go along as conversation memory. */
export const HISTORY_MESSAGES = 8

// Only plain types: no optional or nullable fields, so every strict-mode provider accepts it.
export const answerSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'outfits', 'changes', 'suchen'],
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
    suchen: {
      type: 'array',
      description: 'Höchstens 3 Gegenvorschläge zum Suchen im Netz, nur bei einem neuen Teil oder wenn sie nach etwas fragt, das fehlt; sonst leer',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['text', 'query'],
        properties: {
          text: { type: 'string', description: 'Kurz für den Knopf, z. B. „Cardigan in Salbeigrün“' },
          query: { type: 'string', description: 'Google-Suchbegriff, Deutsch, z. B. „Damen Cardigan salbeigrün Wolle“' },
        },
      },
    },
  },
} as const

export interface Answer {
  text: string
  outfits: OutfitItems[]
  changes: ProposedChange[]
  searches: SearchSuggestion[]
}

/** At most 3 short, non-empty search suggestions; anything else is dropped. */
export function validateSearches(raw: unknown): SearchSuggestion[] {
  return (Array.isArray(raw) ? raw : [])
    .filter(isObj)
    .map((s) => ({ text: typeof s.text === 'string' ? s.text.trim().slice(0, 60) : '', query: typeof s.query === 'string' ? s.query.trim().slice(0, 120) : '' }))
    .filter((s) => s.text && s.query)
    .slice(0, 3)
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

/**
 * `fromOutside`: the turn carried text Claudia did not get from her (a web search, a photo of a stranger's look).
 * Such a turn may not propose changes - a web page must not be able to talk her into a new note or a different weight.
 */
export function validateAnswer(json: unknown, items: Item[], fromOutside = false): Answer {
  const catalog = new Map(items.map((i) => [i.id, i]))
  const text = isObj(json) && typeof json.text === 'string' ? json.text.trim() : ''
  const outfits = (isObj(json) && Array.isArray(json.outfits) ? json.outfits : [])
    .map((o) => toOutfit(isObj(o) ? o.ids : undefined, catalog))
    .filter((o): o is OutfitItems => !!o)
    .slice(0, 3)
  const changes = fromOutside ? [] : validateChanges(isObj(json) ? json.changes : undefined)
  const searches = validateSearches(isObj(json) ? json.suchen : undefined)
  if (!text && !outfits.length) throw new Error('Claudia hat gerade keine Antwort hinbekommen. Frag noch einmal.')
  return { text, outfits, changes, searches }
}

/** How an earlier message reads in the history: photos only as a marker, the image itself is not sent again. */
function historyText(m: ChatMessage) {
  if (m.newPiece) return `${m.text} [Foto: neues Teil ${m.newPiece.id}]`
  if (m.inspoImageId) return `${m.text} [Foto: Outfit-Inspo, das Bild siehst du jetzt nicht mehr]`
  return m.text
}

/**
 * The conversation for the API: fixed system prompt (+ her notes), earlier turns, then the context and the new question.
 * With an inspo photo (data: URL) the question is marked as such and the image follows the text (OpenRouter: text first).
 * With trends (the summary of a web search, trends.ts) they come right before the question.
 */
export function buildMessages(
  context: string,
  history: ChatMessage[],
  question: string,
  notes: Note[] = [],
  { inspoImage, trends }: { inspoImage?: string; trends?: string } = {},
): ApiMessage[] {
  const found = trends ? `Aktuelle Trends aus einer Websuche von heute:\n${trends}\n\n` : ''
  const ask = `Kontext:\n${context}\n\n${found}${inspoImage ? 'Frage zu ihrem Outfit-Inspo-Foto (ein fremder Look, nicht ihr Schrank)' : 'Frage'}: ${question}`
  return [
    { role: 'system', content: systemPrompt + chatNotesBlock(notes) },
    ...history.slice(-HISTORY_MESSAGES).map((m): ApiMessage => ({ role: m.role === 'user' ? 'user' : 'assistant', content: historyText(m) })),
    { role: 'user', content: inspoImage ? [{ type: 'text', text: ask }, { type: 'image_url', image_url: { url: inspoImage } }] : ask },
  ]
}

export async function askClaudia(
  key: string,
  model: string,
  opts: { context: string; history: ChatMessage[]; question: string; items: Item[]; notes?: Note[]; inspoImage?: string; trends?: string; onCost?: OnCost },
): Promise<Answer & { cost?: number }> {
  const { json, cost } = await chatJson(key, {
    model,
    messages: buildMessages(opts.context, opts.history, opts.question, opts.notes, opts),
    schemaName: 'claudia_answer',
    schema: answerSchema,
    // reasoning models spend part of the budget on hidden thinking (~600 tokens seen live); 800 cut answers off
    maxTokens: 2500,
    onCost: opts.onCost,
  })
  return { ...validateAnswer(json, opts.items, Boolean(opts.trends || opts.inspoImage)), cost }
}
