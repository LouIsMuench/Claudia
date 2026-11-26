// Her knobs in plain German, without numbers (Phase 6.10/6.11). Bounds and step live in engine/weights.ts.
import { KNOBS, sanitizeTuning, type Knob, type Tuning } from '../../engine/tuning'
import { TUNING } from '../../engine/weights'

export const KNOB_LABELS: Record<Knob, string> = {
  color: 'Farben, die zusammenpassen',
  formality: 'Passend schick zum Anlass',
  warmth: 'Passend zum Wetter',
  preference: 'Was dir beim Wischen gefallen hat',
  shoes: 'Passende Schuhe',
  style: 'Ein durchgehender Stil',
  history: 'Lange nicht Getragenes',
  suits: 'Farben, die deinem Farbtyp stehen',
  hoodie: 'Hoodies',
  variety: 'Abwechslung im Stapel',
}

export type Direction = 'mehr' | 'weniger' | 'standard'

/** Steps away from the default: +1 = one "mehr", −2 = two "weniger". */
const steps = (m: number) => Math.round(Math.log(m) / Math.log(TUNING.step))

/** e.g. "Hoodies: kommen öfter", "Farben, die zusammenpassen: viel weniger wichtig". */
export function knobText(knob: Knob, multiplier: number): string {
  const s = steps(multiplier)
  const much = Math.abs(s) >= 2 ? 'viel ' : ''
  const phrase =
    knob === 'hoodie'
      ? s > 0 ? `kommen ${much}öfter` : `kommen ${much}seltener`
      : knob === 'variety'
        ? s > 0 ? `${much}mehr` : `${much}weniger`
        : s > 0 ? `${much}wichtiger` : `${much}weniger wichtig`
  return `${KNOB_LABELS[knob]}: ${phrase}`
}

/** One step in a direction, within the bounds; a knob back at its default disappears. */
export function applyStep(tuning: unknown, knob: Knob, direction: Direction): Tuning {
  const next = sanitizeTuning(tuning)
  const m = direction === 'standard' ? 1 : (next[knob] ?? 1) * (direction === 'mehr' ? TUNING.step : 1 / TUNING.step)
  const clamped = Math.min(TUNING.max, Math.max(TUNING.min, m))
  if (direction === 'standard' || steps(clamped) === 0) delete next[knob]
  else next[knob] = clamped
  return next
}

/** The knobs that differ from the default, in fixed order. */
export const changedKnobs = (tuning: unknown) => {
  const t = sanitizeTuning(tuning)
  return KNOBS.flatMap((k) => (t[k] !== undefined ? [[k, t[k]] as const] : []))
}
