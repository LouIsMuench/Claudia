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

/** Hard filter: an item this many warmth levels off the ideal is out. Tops skip the cold side (a coat goes over them); shoes too, if no pair is left otherwise. */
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

/** Formality (factor 2): target level per default occasion id; custom occasions have none. */
export const OCCASION_FORMALITY: Readonly<Record<string, number>> = {
  alltag: 2,
  'uni-arbeit': 2,
  zuhause: 1,
  date: 3,
  ausgehen: 3,
  sport: 1,
  festlich: 5,
  familie: 3,
}
export const FORMALITY = {
  /** score by spread (max − min level) of the clothes: index = spread */
  spreadScore: [1, 1, 0.4, 0],
  /** share of the occasion fit in the factor (rest: spread) */
  occasionShare: 0.4,
  /** "passt zum Anlass" when the average is this close to the target */
  reasonMaxGap: 1,
}

/** Shoes (factor 3): share of the warmth fit when weather is known (rest: formality fit). */
export const SHOES = { warmthShare: 0.4 }

/** Weather warmth (factor 4): reason "passt zu X °C" from this score on. */
export const WARMTH = { reasonMinScore: 0.85, noWeather: 0.5 }

/** Wear history (factor 6) and hoodie rules (SPEC 6.2). */
export const HISTORY = {
  /** worn within this many days → malus */
  recentDays: 3,
  longUnworn: 1,
  normal: 0.5,
  recent: 0,
  /** share of the recent-wear malus a hoodie gets */
  hoodieRecentShare: 0.3,
}
export const HOODIE_CATEGORIES: readonly string[] = ['hoodie', 'sweatjacke']
/** Occasions with a hoodie bonus; 'uni-arbeit' only with a casual bottom. No occasion counts as everyday. */
export const HOODIE_OCCASIONS: readonly string[] = ['alltag', 'zuhause']
export const CASUAL_STYLES: readonly string[] = ['casual', 'sportlich', 'streetwear', 'cozy']

/** Learned preferences (factor 7): w += η · (target − σ(w)), w ∈ [-1, 1]. */
export const LEARNING = {
  rate: { like: 0.3, dislike: 0.3, wearToday: 0.6 },
  target: { like: 1, dislike: 0, wearToday: 1 },
  /** reason "nach deinem Geschmack" from this mean weight on */
  reasonMinWeight: 0.3,
}

/** Weights of the score factors (sum 1) plus the hoodie bonus on top. */
export const FACTOR_WEIGHTS = {
  color: 0.25,
  formality: 0.15,
  warmth: 0.15,
  preference: 0.15,
  shoes: 0.1,
  style: 0.1,
  history: 0.1,
}
export const HOODIE_BONUS = 0.08

/** Variety in the stack: score minus this per earlier use of each piece (hoodies: times hoodieShare). */
export const VARIETY = { penalty: 0.15, hoodieShare: 0.5 }

/** "Mischen": weighted random pick among the best N outfits, weight = score^power. */
export const SHUFFLE = { topN: 8, power: 3 }

/** Layering (SPEC 6.2): a piece of slot 'layer' (cardigan, blazer, vest, zip hoodie) worn open over a top or dress. */
export const LAYER = {
  /** only with known weather and below this felt temperature */
  belowTemp: 20,
  /** layer categories that can also be worn alone (zipped up) as the top */
  alsoTop: ['sweatjacke'] as readonly string[],
  /** tops nothing goes over (already warm and bulky) */
  notOver: ['pullover', 'hoodie', 'sweatshirt', 'sweatjacke'] as readonly string[],
  /** warmth of top + layer = max of both + this, at most 5 */
  warmthBonus: 1,
}

/** Belt (SPEC 6.2): picked after scoring, at most this many formality levels off the bottom. */
export const BELT = { maxFormalityGap: 1 }

/** Jacket hint below this felt temperature or when it rains. */
export const JACKET = { belowTemp: 16 }

/** Shop-check: an outfit with the new piece counts as sensible from this score on (≈ the better half of the example wardrobe). */
export const SHOPCHECK = { minScore: 0.65 }
