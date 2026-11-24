// Entity types from SPEC section 4. Timestamps are epoch milliseconds (JSON-safe for backup);
// calendar days are local 'YYYY-MM-DD' strings. Enum values are ASCII; labels live in src/lib/labels.ts.

export type Id = string

export type Slot = 'top' | 'bottom' | 'onepiece' | 'shoes' | 'outerwear' | 'layer' | 'accessory'
export type Pattern = 'uni' | 'gestreift' | 'kariert' | 'gebluemt' | 'print' | 'logo' | 'gepunktet' | 'sonstiges'
export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter'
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
  category: string
  colors: Color[]
  pattern: Pattern
  material?: string
  styles: string[]
  occasions: Id[]
  seasons: Season[]
  warmth: Level
  formality: Level
  weatherSensitive?: boolean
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
}

export interface Feedback {
  id: Id
  itemIds: Id[]
  verdict: 'like' | 'dislike' | 'wearToday'
  occasion?: Id
  weatherSnapshot?: unknown
  createdAt: number
}

export type JobStatus = 'waiting' | 'segmenting' | 'classifying' | 'review' | 'saved' | 'failed'

export interface Job {
  id: Id
  createdAt: number
  status: JobStatus
  sourceImageId: Id
  error?: string
}

export interface SettingEntry {
  key: string
  value: unknown
}

export interface ChatMessage {
  id: Id
  createdAt: number
  role: 'user' | 'claudia'
  text: string
  outfits?: OutfitItems[]
}
