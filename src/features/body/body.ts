// Body profile (setting `body`): checked on every read, because storage and backups are not trusted.
import { BODY_FIELDS, MEASURES, type BodyFeatures, type BodyProfile, type Measure } from '../../types/domain'

/** youngest and oldest age the birth year may give */
export const AGE = { min: 10, max: 100 } as const

const FIELDS = Object.keys(BODY_FIELDS) as (keyof BodyFeatures)[]
export const MEASURE_FIELDS = Object.keys(MEASURES) as Measure[]
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const intIn = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : undefined)

/** Keeps only valid fields; undefined if nothing is left. `year` is the current year (the birth year must fit it). */
export function sanitizeBody(raw: unknown, year: number): BodyProfile | undefined {
  if (!isObj(raw)) return undefined
  const body: BodyProfile = { updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0 }
  for (const f of FIELDS) if ((BODY_FIELDS[f] as readonly unknown[]).includes(raw[f])) Object.assign(body, { [f]: raw[f] })
  for (const m of MEASURE_FIELDS) {
    const cm = intIn(raw[m], MEASURES[m].min, MEASURES[m].max)
    if (cm) Object.assign(body, { [m]: cm })
  }
  const born = intIn(raw.birthYear, year - AGE.max, year - AGE.min)
  if (born) body.birthYear = born
  return Object.keys(body).length > 1 ? body : undefined
}

/** Age on the given day, from the birth year alone: she may not have had her birthday yet, so it can be one too high. */
export const ageIn = (birthYear: number, year: number) => year - birthYear

/** ASCII context keys for the chat (the system prompt explains them). */
export const MEASURE_KEYS: Record<Measure, string> = {
  heightCm: 'groesseCm',
  bustCm: 'brustCm',
  waistCm: 'tailleCm',
  hipCm: 'hueftCm',
  insideLegCm: 'innenbeinCm',
}

/** Order and English wording of the measurements for the try-on prompt. */
const BODY_PROMPT: Record<Measure, string> = {
  heightCm: 'height',
  bustCm: 'bust circumference',
  waistCm: 'waist circumference',
  hipCm: 'hip circumference',
  insideLegCm: 'inside leg length',
}

/**
 * Her measurements for the image model, so the figure has her proportions and the garment lengths sit where they
 * really would. Empty without measurements, and never an aesthetic judgement: these are the numbers, nothing else.
 */
export function bodyPromptLine(body: BodyProfile | undefined): string {
  const given = MEASURE_FIELDS.filter((m) => body?.[m]).map((m) => `${BODY_PROMPT[m]} ${body![m]} cm`)
  if (!given.length) return ''
  return `Body measurements of the person: ${given.join(', ')}. Build the figure with exactly these proportions and let the garments fall at the lengths these measurements imply. Do not slim, lengthen or otherwise idealise the body.`
}

