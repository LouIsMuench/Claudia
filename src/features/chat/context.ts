// Chat context (SPEC 7.1): everything Claudia knows, as compact JSON. Pure: data and time come in as parameters.
// The wardrobe has < 100 items (SPEC 0), so it always goes in whole; short keys are explained in the system prompt.
import type { Preferences } from '../../engine/preferences'
import type { Weather } from '../../engine/types'
import { addDays, localDay } from '../../lib/format'
import { outfitItemIds } from '../../engine/reserve'
import { AVOID_LABELS, BODY_LABELS, PROFILE_LABELS, STYLE_LABELS } from '../../lib/labels'
import { ageIn, MEASURE_FIELDS, MEASURE_KEYS } from '../body/body'
import { changedKnobs } from '../memory/knobs'
import type { Note } from '../memory/notes'
import type { BodyProfile, ColorProfile, Id, Item, Occasion, Plan, StyleProfile, Trip, WearLog } from '../../types/domain'

const DAY = 86_400_000
const HISTORY_DAYS = 14
/** planned days the chat sees ahead */
const PLAN_DAYS = 14
/** learned item weight from which an item counts as liked / disliked */
const PREF_THRESHOLD = 0.3

export interface ChatContextInput {
  items: Item[]
  occasions: readonly Occasion[]
  wearLogs: WearLog[]
  prefs?: Preferences
  weather?: Weather
  occasion?: Id
  /** only when she switched the colour type on for the chat */
  profile?: ColorProfile
  /** Phase 8: only when she switched it on for the chat; already checked (sanitizeBody) */
  body?: BodyProfile
  /** Phase 8: her style profile, already checked (sanitizeStyle) */
  style?: StyleProfile
  /** her confirmed notes and knobs (Phase 6.11), so Claudia knows what is already set */
  notes?: Note[]
  tuning?: unknown
  /** pieces reserved for a trip (engine/reserve.ts) */
  reserved?: ReadonlySet<Id>
  /** Phase 7.13: the next trip and planned days */
  trips?: Trip[]
  plans?: Plan[]
  /** a piece she photographed in a shop, with what the engine found for it */
  newPiece?: { item: Item; outfitCount: number; examples: Id[][]; similar: Id[]; duplicates: Id[] }
  now: number
}

export function buildChatContext({ items, occasions, wearLogs, prefs, weather, occasion, profile, body, style, notes = [], tuning, newPiece, reserved, trips = [], plans = [], now }: ChatContextInput): string {
  const today = localDay(now)
  const next = trips.filter((t) => t.end >= today).toSorted((a, b) => a.start.localeCompare(b.start))[0]
  const planEntry = (p: Plan) => ({ d: p.date, ...(p.occasion ? { a: p.occasion } : {}), ids: outfitItemIds(p.items) })
  const soon = addDays(today, PLAN_DAYS - 1)
  const active = items.filter((i) => i.status === 'active')
  const ids = new Set(active.map((i) => i.id))
  const since = localDay(now - HISTORY_DAYS * DAY)
  const weights = Object.entries(prefs?.items ?? {}).filter(([id]) => ids.has(id))
  return JSON.stringify({
    heute: new Date(now).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }),
    wetter: weather ? { gefuehlt: Math.round(weather.feelsLike), regen: weather.rain } : null,
    anlass: occasions.find((o) => o.id === occasion)?.label ?? null,
    anlaesse: Object.fromEntries(occasions.map((o) => [o.id, o.label])),
    teile: active.map((i) => itemEntry(i, now)),
    getragen: wearLogs
      .filter((l) => l.date >= since)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((l) => ({ d: l.date, ids: l.itemIds.filter((id) => ids.has(id)) })),
    mag: weights.filter(([, w]) => w >= PREF_THRESHOLD).map(([id]) => id),
    magNicht: weights.filter(([, w]) => w <= -PREF_THRESHOLD).map(([id]) => id),
    ...(profile ? { profil: profileBlock(profile) } : {}),
    ...(body ? { figur: bodyBlock(body, new Date(now).getFullYear()) } : {}),
    ...(style ? { stil: styleBlock(style) } : {}),
    merkzettel: notes.map((n) => ({ z: n.target, t: n.text })),
    ...(newPiece
      ? {
          neuesTeil: {
            ...itemEntry(newPiece.item, now),
            guteOutfits: newPiece.outfitCount,
            beispiele: newPiece.examples,
            aehnlich: newPiece.similar,
            fastGleich: newPiece.duplicates,
          },
        }
      : {}),
    reise: next
      ? {
          name: next.name,
          ort: next.place.name,
          von: next.start,
          bis: next.end,
          outfits: plans.filter((p) => p.tripId === next.id).toSorted((a, b) => a.date.localeCompare(b.date)).map(planEntry),
        }
      : null,
    geplant: plans
      .filter((p) => p.date >= today && p.date <= soon)
      .toSorted((a, b) => a.date.localeCompare(b.date))
      .map(planEntry),
    fuerReise: active.filter((i) => reserved?.has(i.id)).map((i) => i.id),
    regler: Object.fromEntries(changedKnobs(tuning).map(([k, m]) => [k, m > 1 ? 'mehr' : 'weniger'])),
  })
}

/** Her body profile in words; only the fields she filled in. */
function bodyBlock(b: BodyProfile, year: number) {
  const word = <K extends keyof typeof BODY_LABELS>(k: K) => {
    const v = b[k]
    if (!v) return undefined
    const { label, hint } = (BODY_LABELS[k].values as Record<string, { label: string; hint: string }>)[v]!
    return hint ? `${label} (${hint})` : label
  }
  const entries = {
    // measured in cm, so lengths and fit can be judged instead of guessed
    ...Object.fromEntries(MEASURE_FIELDS.filter((m) => b[m]).map((m) => [MEASURE_KEYS[m], b[m]])),
    alter: b.birthYear && ageIn(b.birthYear, year),
    figur: word('shape'),
    beine: word('legs'),
    oberweite: word('bust'),
  }
  return Object.fromEntries(Object.entries(entries).filter(([, v]) => v !== undefined))
}

/** Her style profile in words. */
function styleBlock(s: StyleProfile) {
  return {
    mag: s.likes.map((l) => STYLE_LABELS[l]),
    nie: s.avoid.map((a) => AVOID_LABELS[a]),
    ...(s.words ? { worte: s.words } : {}),
  }
}

/** Her colour type in words, plus the detailed analysis from the photo if there is one. */
function profileBlock(p: ColorProfile) {
  const label = <K extends keyof typeof PROFILE_LABELS>(k: K) => (PROFILE_LABELS[k].values as Record<string, string>)[p[k]]
  return {
    farbtyp: label('colorType'),
    unterton: label('undertone'),
    haut: label('skin'),
    kontrast: label('contrast'),
    haar: label('hair'),
    augen: label('eyes'),
    ...(p.analysis ? { analyse: p.analysis } : {}),
  }
}

/** One wardrobe piece in short keys (explained in the system prompt). */
function itemEntry(i: Item, now: number) {
  return {
    id: i.id,
    k: i.category,
    f: i.colors.map((c) => c.name),
    m: i.pattern,
    ...(i.material ? { mat: i.material } : {}),
    ...(i.cut ? { sn: i.cut } : {}),
    st: i.styles,
    a: i.occasions,
    s: i.seasons,
    w: i.warmth,
    fo: i.formality,
    ...(i.weatherSensitive ? { nr: true } : {}),
    ...(i.beltLoops ? { g: true } : {}),
    ...(i.favorite ? { fav: true } : {}),
    zg: i.lastWornAt === undefined ? null : Math.floor((now - i.lastWornAt) / DAY),
    ...(i.notes ? { n: i.notes } : {}),
  }
}
