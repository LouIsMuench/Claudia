// Classification schema, prompt and validation. The schema is built from the same const arrays the app
// uses, so a new enum value reaches the model automatically. Slot is not asked for: it follows from the category.
import {
  CATEGORIES,
  CATEGORY_SLOT,
  PATTERNS,
  SEASONS,
  STYLES,
  type Category,
  type Id,
  type ItemTags,
  type Level,
  type Occasion,
  type Pattern,
} from '../types/domain'

/** The tags the model fills in; the same fields the review screen and item detail edit. */
export type Draft = ItemTags

const LEVELS = [1, 2, 3, 4, 5] as const

/** Longest cut description kept; enough for "tailliert, hüftlang, Puffärmel, leicht ausgestellt". */
export const CUT_MAX = 80
const CUT_HINT =
  'German, at most 80 characters, comma separated: fit, length and striking cut details, e.g. "tailliert, hüftlang, Puffärmel" or "high waist, weites Bein, knöchellang"; no colour, no material'

/** Strict JSON schema: every property required, no extras, only keywords all providers support. */
export function classificationSchema(occasions: readonly Occasion[]) {
  const arrayOf = (values: readonly string[]) => ({ type: 'array', items: { type: 'string', enum: values } })
  return {
    type: 'object',
    additionalProperties: false,
    required: ['category', 'colors', 'pattern', 'material', 'cut', 'styles', 'occasions', 'seasons', 'warmth', 'formality', 'weatherSensitive', 'beltLoops', 'brand'],
    properties: {
      category: { type: 'string', enum: CATEGORIES },
      colors: {
        type: 'array',
        description: 'Main colour first. 1 to 3 colours.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['hex', 'name', 'share'],
          properties: {
            hex: { type: 'string', description: '#rrggbb' },
            name: { type: 'string', description: 'German colour name, lower case, e.g. "dunkelblau"' },
            share: { type: 'number', description: 'Share of the visible garment, 0 to 1' },
          },
        },
      },
      pattern: { type: 'string', enum: PATTERNS },
      material: { type: 'string', description: 'German, e.g. "Baumwolle", "Denim", "Wolle"; empty if unclear' },
      cut: { type: 'string', description: CUT_HINT },
      styles: arrayOf(STYLES),
      occasions: arrayOf(occasions.map((o) => o.id)),
      seasons: arrayOf(SEASONS),
      warmth: { type: 'integer', enum: LEVELS, description: '1 very light/airy … 5 very warm' },
      formality: { type: 'integer', enum: LEVELS, description: '1 very casual … 5 festive' },
      weatherSensitive: { type: 'boolean', description: 'true if rain would damage it (suede, canvas shoes, silk)' },
      beltLoops: { type: 'boolean', description: 'Bottoms only: true if it has belt loops or is meant to be worn with a belt; false for everything else' },
      brand: { type: 'string', description: 'Only if clearly readable on the garment, else empty' },
    },
  }
}

/** `photo`: an unprocessed photo (shop, hanger, worn) for an assessment; the catalogue uses the cutout. */
export function classificationPrompt(occasions: readonly Occasion[], source: 'cutout' | 'photo' = 'cutout'): string {
  return [
    source === 'cutout'
      ? 'You catalogue clothes for a personal wardrobe app. The photo shows one garment cut out on white.'
      : 'You catalogue clothes for a personal wardrobe app. The photo is unprocessed (e.g. in a shop, on a hanger or worn by someone): describe only the one garment in focus and ignore background, people, price tags and other clothes.',
    'Describe it precisely. Colours: main colour first, real hex values of the fabric (not of shadows), German names.',
    'Give realistic values for warmth and formality, and every occasion and season it really suits.',
    'Hoodies, sweatshirts and pullovers you pull over the head are tops of their own (category hoodie/sweatshirt/pullover).',
    'Anything with a full-length zip or buttons that can be worn open is a layer: zip hoodie or sweat jacket → sweatjacke, knitted cardigan → strickjacke.',
    'Occasions (id: meaning): ' + occasions.map((o) => `${o.id}: ${o.label}`).join(', ') + '.',
  ].join('\n')
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const pick = <T extends string>(allowed: readonly T[], v: unknown): T[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is T => allowed.includes(x as T)))] : []
const level = (v: unknown): Level => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : 3
  return Math.min(5, Math.max(1, n)) as Level
}
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

/** Validates the model's answer. Lenient on details, strict on what the app cannot work without. */
export function validateDraft(json: unknown, occasionIds: readonly Id[]): Draft {
  if (!isObj(json) || !CATEGORIES.includes(json.category as Category))
    throw new Error('Ich konnte das Teil nicht sicher erkennen. Versuch es noch einmal.')
  const category = json.category as Category

  const colors = (Array.isArray(json.colors) ? json.colors : [])
    .filter(isObj)
    .filter((c) => typeof c.hex === 'string' && /^#[0-9a-f]{6}$/i.test(c.hex))
    .slice(0, 3)
    .map((c) => ({ hex: String(c.hex).toLowerCase(), name: text(c.name) ?? 'unbekannt', share: Math.max(0, Number(c.share) || 0) }))
  const total = colors.reduce((s, c) => s + c.share, 0)
  for (const c of colors) c.share = total > 0 ? Math.round((c.share / total) * 100) / 100 : Math.round(100 / colors.length) / 100

  return {
    slot: CATEGORY_SLOT[category],
    category,
    colors,
    pattern: PATTERNS.includes(json.pattern as Pattern) ? (json.pattern as Pattern) : 'sonstiges',
    material: text(json.material),
    cut: text(json.cut)?.slice(0, CUT_MAX),
    styles: pick(STYLES, json.styles),
    occasions: pick(occasionIds, json.occasions),
    seasons: pick(SEASONS, json.seasons),
    warmth: level(json.warmth),
    formality: level(json.formality),
    weatherSensitive: json.weatherSensitive === true,
    // asked for every garment (strict schema has no optional fields), kept only where the app uses it
    beltLoops: CATEGORY_SLOT[category] === 'bottom' && json.beltLoops === true,
    brand: text(json.brand),
  }
}

/** Only the cut, for pieces recognised before the cut description existed ("Schnitte nachtragen"). */
export const cutSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['cut'],
  properties: { cut: { type: 'string', description: CUT_HINT } },
}
export const CUT_PROMPT =
  'You describe clothes for a personal wardrobe app. The photo shows one garment cut out on white. Describe only its cut: fit, length and striking details.'

/** The cut from the answer, trimmed and shortened; undefined if the model gave none. */
export const validateCut = (json: unknown) => (isObj(json) ? text(json.cut)?.slice(0, CUT_MAX) : undefined)
