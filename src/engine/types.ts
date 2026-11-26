import type { ColorType, Id, Item } from '../types/domain'
import type { Preferences } from './preferences'

export interface Weather {
  /** felt temperature in °C for the coming hours */
  feelsLike: number
  rain: boolean
}

export interface EngineContext {
  now: number
  occasion?: Id
  /** missing → no temperature or rain rules (offline, no place yet) */
  weather?: Weather
  /** settings threshold "lange nicht getragen" in days */
  longUnwornDays: number
  /** learned from swipes (learnPreferences); missing → neutral */
  prefs?: Preferences
  /** item ids of outfits already swiped today; left out of a new stack */
  seen?: Id[][]
  /** her colour type, only when it is switched on for suggestions; missing → factor "steht dir" is off */
  profile?: { colorType: ColorType }
  /** her adjustments (setting `tuning`), validated in resolveWeights; missing → defaults */
  tuning?: unknown
}

/** An outfit as the engine sees it, optionally with a layer over the top or dress and a belt. Outerwear and accessories are not part of it (SPEC 6.2). */
export interface Pieces {
  top?: Item
  bottom?: Item
  onepiece?: Item
  shoes?: Item
  layer?: Item
  /** picked after scoring (pickBelt), never part of the score */
  belt?: Item
}

export type FilterName = 'none' | 'occasion' | 'weather' | 'rain' | 'pattern'
/** Why no outfit came out: the first needed slot that ran dry and the filter that emptied it ('none': nothing in the wardrobe). */
export interface EmptyReason {
  slot: 'top' | 'bottom' | 'onepiece' | 'shoes' | 'outfit'
  filter: FilterName
}

/** One score factor: a value in [0, 1] and, if it speaks for the outfit, a short German keyword for the reason text. */
export interface FactorResult {
  score: number
  reason?: string
}
