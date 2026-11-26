import type { Id, Item } from '../types/domain'
import { isBelt, pickBelt } from './belt'
import { colorHarmony } from './color'
import { formality, piecesOf, shoesFit, styleCoherence, warmthFit } from './factors'
import { buildCandidates, idealWarmth } from './filters'
import { history, hoodieBonus, isHoodie } from './history'
import { preference } from './preferences'
import { suits } from './suits'
import type { EmptyReason, EngineContext, FactorResult, Pieces, Weather } from './types'
import { resolveWeights } from './tuning'
import { JACKET, SHOPCHECK, SHUFFLE, VARIETY } from './weights'

export interface Suggestion {
  pieces: Pieces
  score: number
  /** e.g. "Neutral + Akzentfarbe, passt zu 14 °C, Hose lange nicht getragen" */
  reason: string
}

const MAX_REASONS = 3
const outfitId = (ids: Id[]) => ids.toSorted().join('|')

/** Weighted sum of all factors plus the hoodie bonus; the reason joins up to three keywords. */
export function scoreOutfit(p: Pieces, ctx: EngineContext): Suggestion {
  // with her colour type, "steht dir" takes its share from the other factors; without, everything is as before
  const { factors: w, hoodieBonus: hoodieWeight } = resolveWeights(ctx.tuning, !!ctx.profile)
  // listed in reason order: the specific keywords (history, taste, hoodie, colour type) say more than the general ones
  const parts: [number, FactorResult][] = [
    [w.history, history(p, ctx)],
    [w.preference, preference(p, ctx.prefs)],
    [hoodieWeight, hoodieBonus(p, ctx.occasion)],
    ...(ctx.profile ? [[w.suits, suits(p, ctx.profile)] as [number, FactorResult]] : []),
    [w.color, colorHarmony(p)],
    [w.warmth, warmthFit(p, ctx.weather)],
    [w.style, styleCoherence(p)],
    [w.formality, formality(p, ctx.occasion)],
    [w.shoes, shoesFit(p, ctx.occasion, ctx.weather)],
  ]
  const score = parts.reduce((s, [w, f]) => s + w * f.score, 0)
  const reasons = parts
    .map(([, f]) => f.reason)
    .filter((r): r is string => !!r)
    .slice(0, MAX_REASONS)
  const text = reasons.join(', ') || 'Solide Kombi aus deinem Schrank'
  return { pieces: p, score, reason: text[0]!.toUpperCase() + text.slice(1) }
}

/** Every outfit that passes the hard filters, all layer variants included, best first. */
function scoreVariants(items: Item[], ctx: EngineContext, chosenLayer = false): { scored: Suggestion[]; empty?: EmptyReason } {
  const { outfits, empty } = buildCandidates(items, ctx, chosenLayer)
  return { scored: outfits.map((p) => scoreOutfit(p, ctx)).sort((a, b) => b.score - a.score), empty }
}

/** The same outfit with and without a cardigan is one outfit: keep its best variant (the list is sorted best first). */
const baseKey = (p: Pieces) => [p.top, p.bottom, p.onepiece, p.shoes].map((i) => i?.id ?? '').join('|')
function bestVariants(scored: Suggestion[]): Suggestion[] {
  const kept = new Set<string>()
  return scored.filter((s) => !kept.has(baseKey(s.pieces)) && !!kept.add(baseKey(s.pieces)))
}

/** All outfits that pass the hard filters, best first, each with its best layer (or none). */
export function scoreAll(items: Item[], ctx: EngineContext): { scored: Suggestion[]; empty?: EmptyReason } {
  const { scored, empty } = scoreVariants(items, ctx)
  const belts = items.filter(isBelt)
  return { scored: bestVariants(scored).map((s) => withBelt(s, pickBelt(s.pieces, belts, ctx))), empty }
}

const withBelt = (s: Suggestion, belt: Item | undefined): Suggestion => (belt ? { ...s, pieces: { ...s.pieces, belt } } : s)

/** Shop-check: the good outfits a new piece would bring, best first. Outerwear and accessories give none; layers only with weather (SPEC 6.2). */
export function outfitsWith(items: Item[], candidate: Item, ctx: EngineContext): Suggestion[] {
  const good = scoreAll([...items, candidate], ctx).scored.filter((s) => s.score >= SHOPCHECK.minScore)
  // a new belt counts wherever it fits, not only where it beats the belts she already has
  if (isBelt(candidate)) return good.flatMap((s) => (pickBelt(s.pieces, [candidate], ctx) ? [withBelt(s, candidate)] : []))
  return good.filter((s) => piecesOf(s.pieces).some((i) => i.id === candidate.id))
}

/** Claudia's stack: greedy picks, every earlier use of a piece lowers the next outfits with it (less for hoodies). */
export function recommend(items: Item[], ctx: EngineContext, count: number): { suggestions: Suggestion[]; empty?: EmptyReason } {
  const { scored, empty } = scoreAll(items, ctx)
  if (empty) return { suggestions: [], empty }
  // feedback stores the belt too, but it is not part of what makes an outfit
  const beltIds = new Set(items.filter(isBelt).map((i) => i.id))
  const seen = new Set(ctx.seen?.map((ids) => outfitId(ids.filter((id) => !beltIds.has(id)))))
  const used = new Map<Id, number>()
  const rest = scored.filter((s) => !seen.has(outfitId(piecesOf(s.pieces).map((i) => i.id))))
  const suggestions: Suggestion[] = []
  const { variety } = resolveWeights(ctx.tuning, !!ctx.profile)
  const adjusted = (s: Suggestion) =>
    s.score - piecesOf(s.pieces).reduce((sum, i) => sum + (used.get(i.id) ?? 0) * variety * (isHoodie(i) ? VARIETY.hoodieShare : 1), 0)
  while (suggestions.length < count && rest.length) {
    let best = 0
    for (let i = 1; i < rest.length; i++) if (adjusted(rest[i]!) > adjusted(rest[best]!)) best = i
    const [pick] = rest.splice(best, 1)
    suggestions.push(pick!)
    for (const i of piecesOf(pick!.pieces)) used.set(i.id, (used.get(i.id) ?? 0) + 1)
  }
  return { suggestions }
}

/** Pieces kept by "Mischen"; `layer: null` / `belt: null` keep the outfit without one. */
export type Locks = Partial<Record<'top' | 'bottom' | 'onepiece' | 'shoes', Id>> & { layer?: Id | null; belt?: Id | null }

export type Mode = 'separates' | 'onepiece'

// the belt is not compared here: it is attached after the pick
const matches = (p: Pieces, locks: Locks, mode?: Mode) =>
  (!mode || (mode === 'onepiece') === !!p.onepiece) &&
  (typeof locks.belt !== 'string' || !!p.bottom?.beltLoops) &&
  (['top', 'bottom', 'onepiece', 'shoes', 'layer'] as const).every((slot) => locks[slot] === undefined || (p[slot]?.id ?? null) === locks[slot])

/**
 * "Mischen": a new outfit that keeps the locked pieces, picked at random among the best fitting ones.
 * If the locks clash with occasion or weather, those rules are relaxed rather than returning nothing. `mode` keeps it to separates or a dress.
 */
export function shuffle(items: Item[], ctx: EngineContext, locks: Locks, random: () => number, mode?: Mode): Pieces | undefined {
  // locks first, then one variant per outfit: a locked layer must not lose against the same outfit without it
  const fitting = (c: EngineContext) => bestVariants(scoreVariants(items, c, typeof locks.layer === 'string').scored.filter((s) => matches(s.pieces, locks, mode)))
  let pool = fitting(ctx)
  if (!pool.length) pool = fitting({ ...ctx, occasion: undefined, weather: undefined })
  const top = pool.slice(0, SHUFFLE.topN)
  if (!top.length) return undefined
  const weights = top.map((s) => Math.max(s.score, 0.01) ** SHUFFLE.power)
  let r = random() * weights.reduce((a, b) => a + b, 0)
  let pick = top[top.length - 1]!.pieces
  for (let i = 0; i < top.length; i++) {
    r -= weights[i]!
    if (r < 0) {
      pick = top[i]!.pieces
      break
    }
  }
  const belt = locks.belt === null ? undefined : typeof locks.belt === 'string' ? items.find((i) => i.id === locks.belt) : pickBelt(pick, items.filter(isBelt), ctx)
  return belt ? { ...pick, belt } : pick
}

/** Outerwear is not scored (SPEC 6.2): a hint card names the jacket that fits the weather best. */
export function jacketHint(items: Item[], weather: Weather | undefined): { item?: Item; text: string } | undefined {
  if (!weather || (weather.feelsLike >= JACKET.belowTemp && !weather.rain)) return undefined
  const head = `Heute ${Math.round(weather.feelsLike)} °C${weather.rain ? ' und Regen' : ''} – `
  const ideal = idealWarmth(weather.feelsLike)
  const jackets = items.filter((i) => i.status === 'active' && i.slot === 'outerwear')
  const best = jackets.sort((a, b) => Math.abs(a.warmth - ideal) - Math.abs(b.warmth - ideal))[0]
  if (!best) return { text: `${head}zieh dir eine warme Jacke an.` }
  return { item: best, text: `${head}nimm ${best.category === 'mantel' ? 'deinen Mantel' : 'deine Jacke'} mit.` }
}
