// Body profile (setting `body`): checked on every read, because storage and backups are not trusted.
import { BODY_FIELDS, type BodyFeatures, type BodyProfile } from '../../types/domain'

export const HEIGHT = { min: 120, max: 220 } as const
/** youngest and oldest age the birth year may give */
export const AGE = { min: 10, max: 100 } as const

const FIELDS = Object.keys(BODY_FIELDS) as (keyof BodyFeatures)[]
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const intIn = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : undefined)

/** Keeps only valid fields; undefined if nothing is left. `year` is the current year (the birth year must fit it). */
export function sanitizeBody(raw: unknown, year: number): BodyProfile | undefined {
  if (!isObj(raw)) return undefined
  const body: BodyProfile = { updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0 }
  for (const f of FIELDS) if ((BODY_FIELDS[f] as readonly unknown[]).includes(raw[f])) Object.assign(body, { [f]: raw[f] })
  const height = intIn(raw.heightCm, HEIGHT.min, HEIGHT.max)
  if (height) body.heightCm = height
  const born = intIn(raw.birthYear, year - AGE.max, year - AGE.min)
  if (born) body.birthYear = born
  return Object.keys(body).length > 1 ? body : undefined
}

/** Age on the given day, from the birth year alone: she may not have had her birthday yet, so it can be one too high. */
export const ageIn = (birthYear: number, year: number) => year - birthYear
