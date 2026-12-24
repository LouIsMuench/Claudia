// "Was ist gerade angesagt?" (Phase 8.8): step 1 searches the web for current trends, with nothing about her in it.
// Step 2 is the normal Claudia question, with the trend summary as context (ask.ts). SPEC 0, Entscheidung 8.8.
import { chatWithWebSearch, type ChatMessage as ApiMessage, type ModelInfo, type OnCost } from '../../services/openrouter/client'

/** results per search; Exa includes up to 10 results in its price */
export const TREND_RESULTS = 5
/** Exa price per search in USD (OpenRouter docs read 2026-11-26) */
const SEARCH_USD = 0.007
// shortcut: the model decides how many searches it runs; 2 is a guess, check against usage in the live test (8.9)
const EXPECTED_SEARCHES = 2

export const TREND_QUESTION = 'Was ist gerade angesagt – und was davon passt zu mir?'

const SEASONS = ['Winter', 'Winter', 'Frühling', 'Frühling', 'Frühling', 'Sommer', 'Sommer', 'Sommer', 'Herbst', 'Herbst', 'Herbst', 'Winter']

/** The search request: month, season and region only; nothing from her wardrobe or profile goes to the search. */
export function trendMessages(now: number): ApiMessage[] {
  const date = new Date(now)
  const when = date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
  return [
    {
      role: 'system',
      content:
        'Du recherchierst aktuelle Damenmode-Trends im Web. Fasse auf Deutsch 5 bis 7 Trends zusammen, je eine Zeile: Name des Trends, typische Teile, Farben oder Schnitte. Nur Trends, die deine Quellen wirklich nennen; nichts erfinden, keine Marken oder Shops.',
    },
    { role: 'user', content: `Welche Damenmode-Trends sind ${when} (${SEASONS[date.getMonth()]}) in Deutschland und Europa aktuell angesagt?` },
  ]
}

/**
 * Rough cents for the whole trend answer: search request with results, the Claudia question, the searches themselves.
 * Token counts measured in the live run of 2026-12-24 (search 5.9 ct + answer 3.4 ct with Sonnet 5.5); the search
 * results make the request far bigger than a normal question, and the summary is long. Kept slightly high on purpose:
 * the number on the button is a warning, so it may not come out under the real price.
 */
export const trendCents = (m: ModelInfo) => (m.promptPrice * (20000 + 9000) + m.completionPrice * (1200 + 1600)) * 100 + SEARCH_USD * EXPECTED_SEARCHES * 100

/** Runs the search. `found` is false without a search or an answer: a stale answer must not pass for a current one. */
export async function searchTrends(key: string, model: string, now: number, onCost?: OnCost) {
  const res = await chatWithWebSearch(key, { model, messages: trendMessages(now), maxResults: TREND_RESULTS, onCost })
  return { summary: res.text.slice(0, 3000), sources: res.sources, cost: res.cost, found: !!res.text && (res.searches > 0 || res.sources.length > 0) }
}

export const NO_TRENDS = 'Ich konnte gerade keine aktuellen Trends im Netz finden. Versuch es später noch einmal.'
