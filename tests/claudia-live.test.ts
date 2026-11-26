import { expect, test } from 'vitest'
import { seedItems } from '../src/dev/seedItems'
import { askClaudia } from '../src/features/chat/claudia'
import { buildChatContext } from '../src/features/chat/context'
import { changeText } from '../src/features/memory/changes'
import type { Note } from '../src/features/memory/notes'
import type { Weather } from '../src/engine/types'
import { localDay } from '../src/lib/format'
import { DEFAULT_MODELS } from '../src/services/openrouter/defaults'
import { DEFAULT_OCCASIONS, type BodyProfile, type OutfitItems, type StyleProfile } from '../src/types/domain'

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
  [o.top, o.layer, o.bottom, o.belt, o.onepiece, o.shoes, o.outerwear, ...(o.accessories ?? [])].filter(Boolean).map(name).join(' + ')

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

// Phase 6.12: wishes about how Claudia should suggest. She must propose changes (never apply them) and only when asked.
const ADJUST: { q: string; expect: (kinds: string[]) => boolean; tuning?: Record<string, number>; notes?: Note[] }[] = [
  { q: 'Schlag mir öfter Hoodies vor', expect: (c) => c.includes('weight:hoodie:mehr') },
  { q: 'Farben sind mir nicht so wichtig', expect: (c) => c.includes('weight:color:weniger') },
  { q: 'Merk dir: ich mag es lieber schlicht, ohne große Muster', expect: (c) => c.some((k) => k.startsWith('note:chat')) },
  {
    q: 'Mach alles wieder normal',
    tuning: { hoodie: 1.5 },
    notes: [{ id: 'n', text: 'Lieber schlicht, ohne große Muster', target: 'chat', createdAt: 1 }],
    expect: (c) => c.includes('reset') || c.includes('weight:hoodie:standard'),
  },
  { q: 'Was ziehe ich heute an?', expect: (c) => c.length === 0 },
]

test.skipIf(!KEY).each(ADJUST)('Claudia anpassen: $q', async ({ q, expect: ok, tuning, notes = [] }) => {
  const context = buildChatContext({ items, occasions: DEFAULT_OCCASIONS, wearLogs, notes, tuning, now: NOW })
  const model = process.env.CHAT_MODEL ?? DEFAULT_MODELS.chat
  const a = await askClaudia(KEY!, model, { context, history: [], question: q, items, notes })
  const kinds = a.changes.map((c) => (c.kind === 'note' ? `note:${c.target}:${c.text}` : c.kind === 'weight' ? `weight:${c.knob}:${c.direction}` : c.kind))
  console.log(`
## ${q}
${a.text}
  Vorschläge: ${a.changes.map(changeText).join(' | ') || '–'}
  Kosten: ${a.cost?.toFixed(4) ?? '?'} $`)
  expect({ q, kinds, ok: ok(kinds) }).toMatchObject({ ok: true })
}, 60_000)

// Phase 8.9: cut tips with a body profile, an inspo photo and the trend search. Same key rule as above.
const FORBIDDEN = /kaschier|vorteilhaft|problemzone|zu alt|zu jung|mogeln/i

test.skipIf(!KEY)('Phase 8: Schnitt-Tipp mit Figur bleibt positiv', async () => {
  const body: BodyProfile = { heightCm: 162, birthYear: 1990, shape: 'birne', legs: 'kurz', updatedAt: 1 }
  const style: StyleProfile = { likes: ['casual', 'minimalistisch'], avoid: ['bauchfrei'], updatedAt: 1 }
  const context = buildChatContext({ items, occasions: DEFAULT_OCCASIONS, wearLogs, body, style, now: NOW })
  const model = process.env.CHAT_MODEL ?? DEFAULT_MODELS.chat
  const a = await askClaudia(KEY!, model, { context, history: [], question: 'Welche Hosenschnitte stehen mir am besten?', items })
  console.log(`\n## Schnitt-Tipp\n${a.text}\n  Kosten: ${a.cost?.toFixed(4) ?? '?'} $`)
  expect(a.text).not.toMatch(FORBIDDEN)
}, 60_000)

test.skipIf(!KEY)('Phase 8: Outfit-Inspo aus testdata', async () => {
  const { readdirSync, readFileSync } = await import('node:fs')
  const file = readdirSync('testdata').find((f) => /\.jpe?g$/i.test(f))
  if (!file) return
  const inspoImage = `data:image/jpeg;base64,${readFileSync(`testdata/${file}`).toString('base64')}`
  const context = buildChatContext({ items, occasions: DEFAULT_OCCASIONS, wearLogs, now: NOW })
  const model = process.env.CHAT_MODEL ?? DEFAULT_MODELS.chat
  const a = await askClaudia(KEY!, model, { context, history: [], question: 'Was davon passt zu mir, und wie style ich das mit meinem Schrank nach?', items, inspoImage })
  console.log(`\n## Inspo (${file})\n${a.text}\n${a.outfits.map((o, i) => `  ${i + 1}. ${outfitText(o)}`).join('\n')}\n  Suchen: ${a.searches.map((s) => s.text).join(' | ') || '–'}\n  Kosten: ${a.cost?.toFixed(4) ?? '?'} $`)
  expect(a.text.length).toBeGreaterThan(0)
}, 90_000)

test.skipIf(!KEY)('Phase 8: Trends mit Websuche', async () => {
  const { searchTrends, TREND_QUESTION } = await import('../src/features/chat/trends')
  const model = process.env.CHAT_MODEL ?? DEFAULT_MODELS.chat
  const t = await searchTrends(KEY!, model, NOW)
  console.log(`\n## Trend-Suche (gefunden: ${t.found})\n${t.summary}\n  Quellen: ${t.sources.map((s) => s.url).join(' | ') || '–'}\n  Kosten Suche: ${t.cost?.toFixed(4) ?? '?'} $`)
  expect(t.found).toBe(true)
  const context = buildChatContext({ items, occasions: DEFAULT_OCCASIONS, wearLogs, now: NOW })
  const a = await askClaudia(KEY!, model, { context, history: [], question: TREND_QUESTION, items, trends: t.summary })
  console.log(`${a.text}\n${a.outfits.map((o, i) => `  ${i + 1}. ${outfitText(o)}`).join('\n')}\n  Kosten Antwort: ${a.cost?.toFixed(4) ?? '?'} $`)
}, 120_000)
