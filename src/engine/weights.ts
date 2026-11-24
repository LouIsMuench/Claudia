import type { Pattern, Season } from '../types/domain'

// Every tuning knob of the engine lives here (CLAUDE.md). Change values only together with the tests.

/** Ideal item warmth (1–5) for a felt temperature: first row whose `min` the temperature reaches. */
export const IDEAL_WARMTH: readonly { min: number; warmth: number }[] = [
  { min: 25, warmth: 1 },
  { min: 18, warmth: 2 },
  { min: 12, warmth: 3 },
  { min: 5, warmth: 4 },
  { min: -Infinity, warmth: 5 },
]

/** Hard filter: an item this many warmth levels off the ideal is out. Tops skip the cold side (a coat goes over them). */
export const MAX_WARMTH_GAP = 3

/** Seasons that fit a felt temperature (first row whose `min` it reaches). Items without seasons always fit. */
export const SEASONS_BY_TEMP: readonly { min: number; seasons: readonly Season[] }[] = [
  { min: 22, seasons: ['sommer', 'fruehling'] },
  { min: 15, seasons: ['fruehling', 'sommer', 'herbst'] },
  { min: 8, seasons: ['fruehling', 'herbst', 'winter'] },
  { min: -Infinity, seasons: ['herbst', 'winter'] },
]

/** Patterns that do not count as loud; at most one loud pattern among the clothes (shoes excluded). */
export const QUIET_PATTERNS: readonly Pattern[] = ['uni', 'logo']

/** Colour harmony (factor 1). Blue counts as neutral when dark (navy) or muted (denim). */
export const COLOR = {
  navyMaxLightness: 0.3,
  denimMaxSaturation: 0.45,
  /** hue distance up to this many degrees: analogous */
  analogMaxDeg: 30,
  /** hue distance from this many degrees: complementary */
  complementaryMinDeg: 150,
  allNeutral: 0.8,
  oneAccent: 1,
  analog: 1,
  complementary: 0.9,
  /** "knapp daneben" */
  clash: 0.3,
}
