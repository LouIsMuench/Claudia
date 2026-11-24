import { expect, test } from 'vitest'
import { seedItems } from '../src/dev/seedItems'
import { askClaudia } from '../src/features/chat/claudia'
import { buildChatContext } from '../src/features/chat/context'
import type { Weather } from '../src/engine/types'
import { localDay } from '../src/lib/format'
import { DEFAULT_MODELS } from '../src/services/openrouter/defaults'
import { DEFAULT_OCCASIONS, type OutfitItems } from '../src/types/domain'

// Live run against OpenRouter with the example wardrobe. Costs a few cents, so it only runs with a key:
//   $env:OPENROUTER_API_KEY = '...'; npx vitest run tests/claudia-live.test.ts
// Optional CHAT_MODEL overrides the default chat model. The key is never printed.

const KEY = process.env.OPENROUTER_API_KEY
const NOW = Date.UTC(2026, 10, 24, 8)
const DAY = 86_400_000
const items = seedItems(NOW)
const name = (id?: string) => items.find((i) => i.id === id)?.notes
const wearLogs = [
  { id: 'w1', date: localDay(NOW - DAY), itemIds: ['seed-t-shirt-schwarz', 'seed-hoodie-grau'] },
  { id: 'w2', date: localDay(NOW - 2 * DAY), itemIds: ['seed-jeans-blau'] },
]

const QUESTIONS: { q: string; occasion?: string; weather?: Weather }[] = [
  { q: 'Was ziehe ich heute zur Uni an?', occasion: 'uni-arbeit', weather: { feelsLike: 6, rain: true } },
  { q: 'Ich hab heute Abend ein Date beim Italiener. Was soll ich anziehen?', occasion: 'date', weather: { feelsLike: 9, rain: false } },
  { q: 'Was kann ich zu meiner beigen Stoffhose kombinieren?', weather: { feelsLike: 12, rain: false } },
  { q: 'Ich bin im Dezember auf eine Hochzeit eingeladen. Was passt?', occasion: 'festlich' },
  { q: 'Welche Farben passen zu meinem bordeauxfarbenen Hoodie?' },
  { q: 'Soll ich heute meine rote Lederjacke anziehen?', weather: { feelsLike: 10, rain: false } },
]

const outfitText = (o: OutfitItems) =>
  [o.top, o.bottom, o.onepiece, o.shoes, o.outerwear, ...(o.accessories ?? [])].filter(Boolean).map(name).join(' + ')

test.skipIf(!KEY).each(QUESTIONS)('Claudia: $q', async ({ q, occasion, weather }) => {
  const context = buildChatContext({ items, occasions: DEFAULT_OCCASIONS, wearLogs, weather, occasion, now: NOW })
  const model = process.env.CHAT_MODEL ?? DEFAULT_MODELS.chat
  const a = await askClaudia(KEY!, model, { context, history: [], question: q, items })
  console.log(
    `\n## ${q}${occasion ? ` (Anlass ${occasion})` : ''}${weather ? `, ${weather.feelsLike} °C${weather.rain ? ', Regen' : ''}` : ''}\n` +
      `${a.text}\n${a.outfits.map((o, i) => `  ${i + 1}. ${outfitText(o)}`).join('\n')}\n  Kosten: ${a.cost?.toFixed(4) ?? '?'} $`,
  )
  expect(a.text.length).toBeGreaterThan(0)
}, 60_000)
