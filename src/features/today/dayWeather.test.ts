import { expect, test } from 'vitest'
import type { Forecast, HourForecast } from '../../services/weather/openMeteo'
import { activeTarget, dayWeather, weatherHints } from './dayWeather'

const hintTexts = (...a: Parameters<typeof weatherHints>) => weatherHints(...a).map((h) => h.text)

const T0 = new Date(2026, 10, 25, 8).getTime()
const H = 3_600_000

const forecast = (o: { feelsLike?: number; rain?: boolean; uvMax?: number; probs?: number[]; code?: number } = {}): Forecast => {
  const hours: HourForecast[] = (o.probs ?? Array<number>(12).fill(0)).map((p, i) => ({ time: T0 + i * H, feelsLike: 10, precipProbability: p, code: 3, uv: 0 }))
  return {
    fetchedAt: T0,
    current: { temp: 10, feelsLike: 10, code: o.code ?? 3, wind: 5, precipProbability: 0 },
    today: { min: 5, max: 12 },
    hours,
    feelsLike: o.feelsLike ?? 10,
    rain: o.rain ?? false,
    uvMax: o.uvMax ?? 0,
  }
}
const place = { name: 'Halle', region: '', lat: 51.5, lon: 12 }

test('a day target only counts on its own day; a one-time place needs a place', () => {
  expect(activeTarget({ day: '2026-11-25', kind: 'uni' }, '2026-11-25')).toEqual({ day: '2026-11-25', kind: 'uni' })
  expect(activeTarget({ day: '2026-11-24', kind: 'temp', place }, '2026-11-25')).toBeUndefined()
  expect(activeTarget({ day: '2026-11-25', kind: 'temp' }, '2026-11-25')).toBeUndefined()
  expect(activeTarget(null, '2026-11-25')).toBeUndefined()
})

test('day weather: home alone, or the colder place and rain at either', () => {
  expect(dayWeather(undefined, undefined)).toBeUndefined()
  expect(dayWeather(forecast({ feelsLike: 8 }), undefined)).toEqual({ feelsLike: 8, rain: false })
  expect(dayWeather(forecast({ feelsLike: 8 }), forecast({ feelsLike: 3, rain: true }))).toEqual({ feelsLike: 3, rain: true })
  expect(dayWeather(forecast({ feelsLike: 2, rain: true }), forecast({ feelsLike: 9 }))).toEqual({ feelsLike: 2, rain: true })
})

test('rain hint from 30 % with the first hour and the peak; none below', () => {
  expect(hintTexts([{ where: 'zu Hause', forecast: forecast({ probs: [0, 10, 29, 20] }) }])).toEqual([])
  const probs = [0, 0, 0, 0, 0, 0, 40, 70, 20, 0, 0, 0]
  expect(hintTexts([{ where: 'zu Hause', forecast: forecast({ probs }) }])).toEqual(['Regen möglich ab ca. 14 Uhr (bis 70 %) – Schirm einpacken.'])
})

test('rain now wins; with two places the hint names the place', () => {
  expect(hintTexts([{ where: 'zu Hause', forecast: forecast({ code: 63 }) }])).toEqual(['Es regnet gerade – nimm einen Schirm mit.'])
  const dry = forecast()
  const wet = forecast({ probs: [0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 0, 0] })
  expect(hintTexts([{ where: 'zu Hause', forecast: dry }, { where: 'an der Uni', forecast: wet }])).toEqual([
    'Regen möglich an der Uni ab ca. 10 Uhr (bis 50 %) – Schirm einpacken.',
  ])
})

test('UV hint only above 3 (rounded), with the highest value', () => {
  expect(hintTexts([{ where: 'zu Hause', forecast: forecast({ uvMax: 3.4 }) }])).toEqual([])
  expect(hintTexts([{ where: 'zu Hause', forecast: forecast({ uvMax: 3.6 }) }])).toEqual(['UV-Index bis 4 – denk an Sonnencreme.'])
  expect(hintTexts([{ where: 'zu Hause', forecast: forecast({ uvMax: 2 }) }, { where: 'in Halle', forecast: forecast({ uvMax: 6.2 }) }])).toEqual([
    'UV-Index bis 6 in Halle – denk an Sonnencreme.',
  ])
})
