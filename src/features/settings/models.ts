import type { ModelInfo } from '../../services/openrouter/client'
import type { ModelRole, ModelSettings } from '../../services/openrouter/defaults'

// image models also list structured output, but are slow and pricey for text: keep them to the try-on
export const ROLES: { role: ModelRole; label: string; fits: (m: ModelInfo) => boolean }[] = [
  { role: 'classify', label: 'Erkennen', fits: (m) => m.vision && m.structured && !m.imageOutput },
  { role: 'chat', label: 'Chat', fits: (m) => m.structured && !m.imageOutput },
  { role: 'analyze', label: 'Farbanalyse', fits: (m) => m.vision && m.structured && !m.imageOutput },
  { role: 'image', label: 'Anprobe', fits: (m) => m.imageOutput },
]

/** Models that can do at least one job, matching every word of the query in name or id; best fits first, max 20. */
export function searchModels(models: readonly ModelInfo[], query: string): ModelInfo[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return models
    .filter((m) => ROLES.some((r) => r.fits(m)))
    .filter((m) => words.every((w) => `${m.id} ${m.name}`.toLowerCase().includes(w)))
    .toSorted((a, b) => Number(b.id.toLowerCase().startsWith(words[0]!)) - Number(a.id.toLowerCase().startsWith(words[0]!)))
    .slice(0, 20)
}

/** Her list: the models in use first (in role order), then the added ones; no duplicates. */
export const myModelIds = (current: ModelSettings, added: readonly string[]) => [...new Set([...ROLES.map((r) => current[r.role]), ...added])]

/** Rough cents: one classification (~1500 in / ~400 out), one chat question (~5000 in / ~1000 out incl. thinking, seen live). */
export const classifyCents = (m: ModelInfo) => (m.promptPrice * 1500 + m.completionPrice * 400) * 100
/** one "Schnitte nachtragen" call: small image, tiny answer */
export const cutCents = (m: ModelInfo) => (m.promptPrice * 1000 + m.completionPrice * 150) * 100
// measured live on 2026-12-24: 2.6-3.4 ct per question with Sonnet 5.5, where the old assumption promised 2.0.
// This one only helps her compare models in the settings, so it sits on the measurement (3.4 ct) instead of above it;
// the two numbers she confirms before spending (trend button, try-on) keep their headroom.
export const chatCents = (m: ModelInfo) => (m.promptPrice * 9000 + m.completionPrice * 1600) * 100
/** Colour analysis: one 1600 px photo + prompt (~2500 in), detailed text plus thinking (~1500 out). Unverified until the first live run. */
export const analyzeCents = (m: ModelInfo) => (m.promptPrice * 2500 + m.completionPrice * 1500) * 100
