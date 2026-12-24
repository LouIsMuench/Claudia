// Entity types from SPEC section 4. Timestamps are epoch milliseconds (JSON-safe for backup);
// calendar days are local 'YYYY-MM-DD' strings. Enum values are ASCII; labels live in src/lib/labels.ts.

export type Id = string

// Enum values as const arrays: the types, the labels (src/lib/labels.ts) and the classification
// JSON schema are all derived from these, so they cannot drift apart.
export const SLOTS = ['top', 'bottom', 'onepiece', 'shoes', 'outerwear', 'layer', 'accessory'] as const
export type Slot = (typeof SLOTS)[number]

/** Category → slot. Hoodie, sweatshirt and pullover are tops; open pieces worn over a top are layers, a zip hoodie also counts as a top (SPEC 6.2). */
export const CATEGORY_SLOT = {
  tshirt: 'top',
  top: 'top',
  bluse: 'top',
  hemd: 'top',
  pullover: 'top',
  hoodie: 'top',
  sweatshirt: 'top',
  strickjacke: 'layer',
  blazer: 'layer',
  weste: 'layer',
  sweatjacke: 'layer',
  jeans: 'bottom',
  hose: 'bottom',
  leggings: 'bottom',
  shorts: 'bottom',
  rock: 'bottom',
  kleid: 'onepiece',
  jumpsuit: 'onepiece',
  sneaker: 'shoes',
  stiefel: 'shoes',
  ankleboots: 'shoes',
  sandalen: 'shoes',
  ballerinas: 'shoes',
  pumps: 'shoes',
  halbschuhe: 'shoes',
  jacke: 'outerwear',
  mantel: 'outerwear',
  tasche: 'accessory',
  guertel: 'accessory',
  schal: 'accessory',
  muetze: 'accessory',
  schmuck: 'accessory',
  sonstiges: 'accessory',
} as const satisfies Record<string, Slot>
export type Category = keyof typeof CATEGORY_SLOT
export const CATEGORIES = Object.keys(CATEGORY_SLOT) as Category[]

export const PATTERNS = ['uni', 'gestreift', 'kariert', 'gebluemt', 'print', 'logo', 'gepunktet', 'sonstiges'] as const
export type Pattern = (typeof PATTERNS)[number]

export const SEASONS = ['fruehling', 'sommer', 'herbst', 'winter'] as const
export type Season = (typeof SEASONS)[number]

export const STYLES = [
  'casual',
  'sportlich',
  'elegant',
  'streetwear',
  'klassisch',
  'cozy',
  'boho',
  'minimalistisch',
] as const
export type Style = (typeof STYLES)[number]

/** Colour type profile (Phase 6): features read from the avatar photo or set by hand. */
export const UNDERTONES = ['warm', 'kuehl', 'neutral'] as const
export const SKIN_TONES = ['hell', 'mittel', 'dunkel'] as const
export const CONTRASTS = ['niedrig', 'mittel', 'hoch'] as const
export const HAIR_COLORS = ['blond', 'rotblond', 'rot', 'hellbraun', 'dunkelbraun', 'schwarz', 'grau'] as const
export const EYE_COLORS = ['blau', 'gruen', 'grau', 'hellbraun', 'dunkelbraun'] as const
export const COLOR_TYPES = ['fruehling', 'sommer', 'herbst', 'winter'] as const
export type ColorType = (typeof COLOR_TYPES)[number]

/** The features of the profile, in display order; the analysis schema is built from these. */
export const PROFILE_FIELDS = {
  undertone: UNDERTONES,
  skin: SKIN_TONES,
  contrast: CONTRASTS,
  hair: HAIR_COLORS,
  eyes: EYE_COLORS,
  colorType: COLOR_TYPES,
} as const
export type ProfileFeatures = { -readonly [K in keyof typeof PROFILE_FIELDS]: (typeof PROFILE_FIELDS)[K][number] }

/** Setting `profile`. `profileInChat` / `profileInEngine` (missing = on) switch its effect off. */
export interface ColorProfile extends ProfileFeatures {
  /** detailed colour analysis in German from the photo model; context for Claudia in the chat */
  analysis?: string
  source: 'photo' | 'manual'
  updatedAt: number
}

/** Style profile (Phase 8): what she likes and what she never wears. Only for the chat. */
export const AVOIDS = [
  'bauchfrei',
  'kurze-roecke',
  'tiefe-ausschnitte',
  'eng',
  'oversize',
  'grosse-muster',
  'knallige-farben',
  'rollkragen',
  'hohe-absaetze',
  'kleider-roecke',
] as const
export type Avoid = (typeof AVOIDS)[number]

/** Setting `styleProfile`. */
export interface StyleProfile {
  likes: Style[]
  avoid: Avoid[]
  /** her own words, e.g. "schlicht, gemütlich, gern ein Farbklecks" */
  words?: string
  updatedAt: number
}

/** Body profile (Phase 8): rough on purpose, nothing to measure except height. Only for the chat. */
export const BODY_SHAPES = ['sanduhr', 'birne', 'apfel', 'rechteck', 'dreieck'] as const
export const LEG_LENGTHS = ['kurz', 'mittel', 'lang'] as const
export const BUST_SIZES = ['klein', 'mittel', 'gross'] as const
export const BODY_FIELDS = { shape: BODY_SHAPES, legs: LEG_LENGTHS, bust: BUST_SIZES } as const
export type BodyFeatures = { -readonly [K in keyof typeof BODY_FIELDS]?: (typeof BODY_FIELDS)[K][number] }

/**
 * Tape-measure values in cm, so Claudia gets the proportions right in a try-on image and can judge lengths.
 * Ranges are generous on purpose: they only catch typos, they do not define a normal body.
 */
export const MEASURES = {
  heightCm: { min: 120, max: 220 },
  bustCm: { min: 60, max: 160 },
  waistCm: { min: 45, max: 150 },
  hipCm: { min: 60, max: 170 },
  insideLegCm: { min: 50, max: 110 },
} as const
export type Measure = keyof typeof MEASURES

/** Setting `body`; every field optional. `bodyInChat` (missing = on) switches its use in the chat off. */
export interface BodyProfile extends BodyFeatures, Partial<Record<Measure, number>> {
  birthYear?: number
  updatedAt: number
}

/** Default occasions with stable IDs; the user can rename and add more in settings. */
export const DEFAULT_OCCASIONS: readonly Occasion[] = [
  { id: 'alltag', label: 'Alltag' },
  { id: 'uni-arbeit', label: 'Uni/Arbeit' },
  { id: 'zuhause', label: 'Gemütlich/Zuhause' },
  { id: 'date', label: 'Date' },
  { id: 'ausgehen', label: 'Ausgehen/Party' },
  { id: 'sport', label: 'Sport' },
  { id: 'festlich', label: 'Festlich' },
  { id: 'familie', label: 'Familie' },
]

export type ItemStatus = 'active' | 'archived' | 'sortOut'
export type Level = 1 | 2 | 3 | 4 | 5

export interface Color {
  hex: string
  name: string
  share: number
}

export interface Occasion {
  id: Id
  label: string
}

export interface Item {
  id: Id
  createdAt: number
  updatedAt: number
  photoOriginalId: Id
  photoCutoutId: Id
  thumbnailId: Id
  slot: Slot
  category: Category
  colors: Color[]
  pattern: Pattern
  material?: string
  /** cut, length and fit in a few German words, e.g. "tailliert, hüftlang, Puffärmel" (SPEC 0, Phase 8) */
  cut?: string
  styles: Style[]
  occasions: Id[]
  seasons: Season[]
  warmth: Level
  formality: Level
  weatherSensitive?: boolean
  /** bottoms only: has belt loops / is worn with a belt (SPEC 6.2) */
  beltLoops?: boolean
  brand?: string
  notes?: string
  price?: number
  favorite: boolean
  status: ItemStatus
  wearCount: number
  lastWornAt?: number
  aiRaw?: unknown
  userEdited: boolean
}

/** The descriptive fields of an item: what classification fills in and the tag editor changes. */
export type ItemTags = Pick<
  Item,
  'slot' | 'category' | 'colors' | 'pattern' | 'material' | 'cut' | 'styles' | 'occasions' | 'seasons' | 'warmth' | 'formality' | 'weatherSensitive' | 'beltLoops' | 'brand' | 'price' | 'notes'
>

export interface StoredImage {
  id: Id
  blob: Blob
}

export interface OutfitItems {
  top?: Id
  bottom?: Id
  onepiece?: Id
  shoes?: Id
  outerwear?: Id
  layer?: Id
  /** only with a bottom that has belt loops */
  belt?: Id
  accessories?: Id[]
}

export interface Outfit {
  id: Id
  createdAt: number
  items: OutfitItems
  occasion?: Id
  source: 'claudia' | 'manual' | 'chat' | 'shopcheck'
  saved: boolean
  tryOnImageId?: Id
  tryOnMeta?: { model: string; avatarId: Id; createdAt: number; cost: number }
}

export interface WearLog {
  id: Id
  date: string
  itemIds: Id[]
  outfitId?: Id
  /** memory of the day (Phase 7.3): free text, e.g. where and with whom */
  note?: string
  /** memory photos in `images` */
  photoIds?: Id[]
}

/** A trip (Phase 7): dates are local days (YYYY-MM-DD) like WearLog.date, so the indices sort. */
export interface Trip {
  id: Id
  createdAt: number
  name: string
  place: { name: string; lat: number; lon: number }
  start: string
  end: string
  outfitsPerDay: number
  occasions: Id[]
  /** her own packing points */
  packItems: { text: string; done: boolean }[]
  /** wardrobe pieces ticked off on the packing list */
  packedItemIds: Id[]
  /** "ist sauber" on the wash reminder */
  washedItemIds: Id[]
  /** reminder cards she finished or swiped away */
  doneReminders: ('wash' | 'pack')[]
  /** weather the outfits were planned with (services/weather/tripWeather.ts) */
  weather?: { date: string; feelsLike: number; rain: boolean; source: 'forecast' | 'lastYear' }[]
}

/** An outfit planned for a day (Phase 7), alone or as part of a trip. */
export interface Plan {
  id: Id
  createdAt: number
  date: string
  items: OutfitItems
  occasion?: Id
  tripId?: Id
  source: 'trip' | 'lookbook' | 'combine' | 'suggestion' | 'chat'
}

export interface Feedback {
  id: Id
  itemIds: Id[]
  verdict: 'like' | 'dislike' | 'wearToday'
  occasion?: Id
  weatherSnapshot?: unknown
  createdAt: number
}

/**
 * waiting → segmenting → classifying → review → (item saved, job deleted); failed can be retried.
 * The status is the step the job needs next; a step that was cut off by closing the app simply runs again.
 */
export type JobStatus = 'waiting' | 'segmenting' | 'classifying' | 'review' | 'failed'

export interface Job {
  id: Id
  createdAt: number
  status: JobStatus
  /** Resized photo; becomes the item's photoOriginal. */
  sourceImageId: Id
  cutoutId?: Id
  thumbnailId?: Id
  /** Validated classification result, edited on the review screen. */
  draft?: unknown
  /** Unfiltered model answer, kept on the item as aiRaw. */
  aiRaw?: unknown
  /** Cost of the classification call in USD, if the API reported it. */
  cost?: number
  error?: string
}

export interface SettingEntry {
  key: string
  value: unknown
}

/** A change Claudia proposes in the chat (Phase 6.11); carried out only when she accepts it. */
export interface ProposedChange {
  kind: 'note' | 'weight' | 'reset'
  /** note */
  text?: string
  target?: 'chat' | 'anprobe'
  /** weight: a knob from engine/tuning.ts */
  knob?: string
  direction?: 'mehr' | 'weniger' | 'standard'
  state: 'open' | 'accepted' | 'declined'
}

export interface ChatMessage {
  id: Id
  createdAt: number
  role: 'user' | 'claudia'
  text: string
  outfits?: OutfitItems[]
  changes?: ProposedChange[]
  /** her message: a piece she photographed in a shop (not in the wardrobe); its thumbnail lives in `images` */
  newPiece?: Item
  /** her message: an outfit inspiration photo (Phase 8.7), stored in `images`; not in the wardrobe */
  inspoImageId?: Id
  /** she tapped "Gekauft": the photo went into the wardrobe queue */
  pieceAdded?: boolean
  /** Claudia's message: the web pages her trend answer is based on (Phase 8.8) */
  sources?: { url: string; title: string }[]
  /** Claudia's message: alternatives to look for, opened as a Google search */
  searches?: SearchSuggestion[]
}

export interface SearchSuggestion {
  text: string
  query: string
}
