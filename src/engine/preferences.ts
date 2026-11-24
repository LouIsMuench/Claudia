import type { Feedback, Id } from '../types/domain'
import { piecesOf } from './factors'
import type { FactorResult, Pieces } from './types'
import { LEARNING } from './weights'

/** Learned weights per item and per item pair, each in [-1, 1]; missing means 0. */
export interface Preferences {
  items: Record<Id, number>
  pairs: Record<string, number>
}

export const pairKey = (a: Id, b: Id) => (a < b ? `${a}|${b}` : `${b}|${a}`)
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
const clamp = (x: number) => Math.max(-1, Math.min(1, x))

function pairsOf(ids: Id[]): string[] {
  const keys: string[] = []
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) keys.push(pairKey(ids[i]!, ids[j]!))
  return keys
}

/** Replays all swipes in time order (SPEC 0): nothing to store besides the feedback itself. */
export function learnPreferences(feedback: Pick<Feedback, 'itemIds' | 'verdict' | 'createdAt'>[]): Preferences {
  const prefs: Preferences = { items: {}, pairs: {} }
  const step = (table: Record<string, number>, key: string, verdict: Feedback['verdict']) => {
    const w = table[key] ?? 0
    table[key] = clamp(w + LEARNING.rate[verdict] * (LEARNING.target[verdict] - sigmoid(w)))
  }
  for (const f of [...feedback].sort((a, b) => a.createdAt - b.createdAt)) {
    for (const id of f.itemIds) step(prefs.items, id, f.verdict)
    for (const key of pairsOf(f.itemIds)) step(prefs.pairs, key, f.verdict)
  }
  return prefs
}

/** Factor 7: mean learned weight of the pieces and their pairs, mapped from [-1, 1] to [0, 1]. */
export function preference(p: Pieces, prefs: Preferences | undefined): FactorResult {
  if (!prefs) return { score: 0.5 }
  const ids = piecesOf(p).map((i) => i.id)
  const weights = [...ids.map((id) => prefs.items[id] ?? 0), ...pairsOf(ids).map((k) => prefs.pairs[k] ?? 0)]
  const mean = weights.reduce((s, w) => s + w, 0) / weights.length
  return mean >= LEARNING.reasonMinWeight ? { score: (mean + 1) / 2, reason: 'nach deinem Geschmack' } : { score: (mean + 1) / 2 }
}
