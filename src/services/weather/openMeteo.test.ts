import { afterEach, expect, test, vi } from 'vitest'
import { OfflineError } from '../../lib/errors'
import { fetchForecast, parseForecast, parsePlaces, searchPlaces } from './openMeteo'

afterEach(() => vi.unstubAllGlobals())

const H = 3_600_000
const T0 = 1_795_474_800 // a full hour, epoch seconds

const raw = (probs: number[], feels: number[], precipitation = 0) => ({
  current: { temperature_2m: 2, apparent_temperature: -1, precipitation, precipitation_probability: 0, weather_code: 3, wind_speed_10m: 8 },
  hourly: {
    time: feels.map((_, i) => T0 + i * 3600),
    apparent_temperature: feels,
    precipitation_probability: probs,
    weather_code: feels.map(() => 3),
  },
  daily: { temperature_2m_min: [0.5], temperature_2m_max: [3.1] },
})

test('felt temperature is the mean of the next 12 hours from the current hour', () => {
  const feels = [100, 100, ...Array<number>(12).fill(10), 100] // hours before now and after the window are ignored
  const f = parseForecast(raw(feels.map(() => 0), feels), T0 * 1000 + 2 * H + 20 * 60_000)
  expect(f.hours).toHaveLength(12)
  expect(f.feelsLike).toBe(10)
  expect(f.rain).toBe(false)
  expect(f.today).toEqual({ min: 0.5, max: 3.1 })
})

test('rain when any hour in the window reaches 50 %, or it is raining now', () => {
  const feels = Array<number>(24).fill(5)
  const probs = feels.map((_, i) => (i === 11 ? 50 : 10))
  expect(parseForecast(raw(probs, feels), T0 * 1000).rain).toBe(true)
  expect(parseForecast(raw(probs, feels), T0 * 1000 + 12 * H).rain).toBe(false)
  expect(parseForecast(raw(feels.map(() => 0), feels, 0.3), T0 * 1000).rain).toBe(true)
})

test('UV max is the highest hourly UV in the window; null hours count as 0', () => {
  const feels = Array<number>(14).fill(10)
  const data = raw(feels.map(() => 0), feels)
  const uv: (number | null)[] = feels.map((_, i) => (i === 3 ? 5.2 : i === 13 ? 9 : null))
  const f = parseForecast({ ...data, hourly: { ...data.hourly, uv_index: uv } }, T0 * 1000)
  expect(f.uvMax).toBe(5.2)
  expect(parseForecast(raw([0], [5]), T0 * 1000).uvMax).toBe(0)
})

test('an empty hourly window falls back to the current values', () => {
  const f = parseForecast(raw([0], [5]), T0 * 1000 + 30 * H)
  expect(f.hours).toEqual([])
  expect(f.feelsLike).toBe(-1)
})

test('unexpected data is rejected', () => {
  expect(() => parseForecast({ current: {} }, 0)).toThrow('bad weather data')
  expect(() => parseForecast({ ...raw([0], [5]), current: { ...raw([0], [5]).current, apparent_temperature: null } }, 0)).toThrow('bad weather data')
})

test('places: missing results means none; region joins state and country', () => {
  expect(parsePlaces({ generationtime_ms: 0.1 })).toEqual([])
  expect(parsePlaces({ results: [{ name: 'Berlin', latitude: 52.5, longitude: 13.4, admin1: 'Berlin', country: 'Deutschland' }, { name: 'x' }] })).toEqual([
    { name: 'Berlin', region: 'Deutschland', lat: 52.5, lon: 13.4 },
  ])
})

test('requests go to Open-Meteo with unixtime; offline becomes OfflineError', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(raw([0], [5])))))
  await fetchForecast({ lat: 52.5, lon: 13.4 }, T0 * 1000)
  const url = String(vi.mocked(fetch).mock.calls[0]![0])
  expect(url).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=52\.5&longitude=13\.4/)
  expect(url).toContain('timeformat=unixtime')
  expect(await searchPlaces('B')).toEqual([])
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
  await expect(searchPlaces('Berlin')).rejects.toBeInstanceOf(OfflineError)
})
