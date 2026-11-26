import { FACTOR_WEIGHTS, HOODIE_BONUS, SUITS, TUNING, VARIETY } from './weights'

/** The knobs she may turn (via Claudia, after confirming): the factor weights incl. "steht dir", the hoodie bonus and variety. */
export const KNOBS = ['color', 'formality', 'warmth', 'preference', 'shoes', 'style', 'history', 'suits', 'hoodie', 'variety'] as const
export type Knob = (typeof KNOBS)[number]
export type Tuning = Partial<Record<Knob, number>>

export interface Weights {
  factors: Record<keyof typeof FACTOR_WEIGHTS | 'suits', number>
  hoodieBonus: number
  variety: number
}

/** Only known knobs with a finite number, clamped to the allowed range. Anything else from storage is dropped. */
export function sanitizeTuning(raw: unknown): Tuning {
  if (typeof raw !== 'object' || raw === null) return {}
  const out: Tuning = {}
  for (const k of KNOBS) {
    const v = Object.hasOwn(raw, k) ? (raw as Record<string, unknown>)[k] : undefined
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(TUNING.max, Math.max(TUNING.min, v))
  }
  return out
}

/**
 * The weights the engine scores with. Defaults stay exact without adjustments; with them the factor weights are
 * scaled by her multipliers and normalised back to their default total. "steht dir" only counts with a profile.
 */
export function resolveWeights(raw: unknown, withProfile: boolean): Weights {
  const t = sanitizeTuning(raw)
  const k = withProfile ? 1 - SUITS.weight : 1
  const base = { ...(Object.fromEntries(Object.entries(FACTOR_WEIGHTS).map(([f, w]) => [f, k * w])) as Record<keyof typeof FACTOR_WEIGHTS, number>), suits: withProfile ? SUITS.weight : 0 }
  const names = Object.keys(base) as (keyof typeof base)[]
  let factors = base
  if (names.some((f) => t[f] !== undefined)) {
    const scaled = Object.fromEntries(names.map((f) => [f, base[f] * (t[f] ?? 1)])) as typeof base
    const total = names.reduce((s, f) => s + base[f], 0)
    const sum = names.reduce((s, f) => s + scaled[f], 0)
    factors = Object.fromEntries(names.map((f) => [f, (scaled[f] * total) / sum])) as typeof base
  }
  return { factors, hoodieBonus: HOODIE_BONUS * (t.hoodie ?? 1), variety: VARIETY.penalty * (t.variety ?? 1) }
}
