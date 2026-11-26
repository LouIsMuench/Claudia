import { expect, test } from 'vitest'
import { seedItems } from '../src/dev/seedItems'
import { jacketHint, recommend } from '../src/engine/recommend'
import type { Weather } from '../src/engine/types'
import type { Item } from '../src/types/domain'

// Runs the engine on the example wardrobe for five days. Prints the stacks with SHOW_STACKS=1.

const NOW = Date.UTC(2026, 10, 24, 8)
const items = seedItems(NOW)
const DAYS: { title: string; occasion?: string; weather: Weather }[] = [
  { title: 'Kalter Regentag, Uni/Arbeit', occasion: 'uni-arbeit', weather: { feelsLike: 4, rain: true } },
  { title: 'Milder Herbsttag, Alltag', occasion: 'alltag', weather: { feelsLike: 13, rain: false } },
  { title: 'Sommerabend, Date', occasion: 'date', weather: { feelsLike: 26, rain: false } },
  { title: 'Kühler Abend, Ausgehen/Party', occasion: 'ausgehen', weather: { feelsLike: 9, rain: false } },
  { title: 'Grauer Sonntag, Gemütlich/Zuhause', occasion: 'zuhause', weather: { feelsLike: 6, rain: false } },
]
const name = (i: Item | undefined) => i?.notes

test.each(DAYS)('$title: five varied outfits with shoes and a reason', ({ title, occasion, weather }) => {
  const { suggestions, empty } = recommend(items, { now: NOW, occasion, weather, longUnwornDays: 60 }, 5)
  expect(empty).toBeUndefined()
  expect(suggestions).toHaveLength(5)
  for (const s of suggestions) {
    expect(s.pieces.shoes).toBeDefined()
    expect(weather.rain && s.pieces.shoes?.weatherSensitive).not.toBe(true)
  }
  if (process.env.SHOW_STACKS) {
    const hint = jacketHint(items, weather)
    const lines = suggestions.map(
      (s, i) =>
        `  ${i + 1}. ${[s.pieces.top, s.pieces.layer, s.pieces.bottom, s.pieces.onepiece, s.pieces.shoes].filter(Boolean).map(name).join(' + ')}  (${s.score.toFixed(2)})\n     „${s.reason}“`,
    )
    console.log(`\n## ${title} – gefühlt ${weather.feelsLike} °C${weather.rain ? ', Regen' : ''}\n${lines.join('\n')}${hint ? `\n  Hinweis: ${hint.text}${hint.item ? ` (${name(hint.item)})` : ''}` : ''}`)
  }
})
