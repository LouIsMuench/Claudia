import { addDays } from '../../lib/format'
import { getJson } from './openMeteo'

// Weather at a trip destination (Phase 7.7). Docs read 2026-11-26: forecast_days 0–16 (start_date/end_date inside that window);
// the archive API has actual past weather (ERA5, 5 days delay, no precipitation probability), free, no key, CC BY 4.0.

const FORECAST = 'https://api.open-meteo.com/v1/forecast'
const ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive'
/** today plus 15 days = the 16 forecast days */
const FORECAST_DAYS = 16
const RAIN_PROBABILITY = 50
const RAIN_MM = 1
/** "Wetter für deine Reise ist jetzt bekannt": a forecast this many degrees off last year, or rain flipped */
const CHANGED_DEGREES = 5

export interface TripDayWeather {
  date: string
  feelsLike: number
  rain: boolean
  /** forecast, or last year's actual weather on the same days */
  source: 'forecast' | 'lastYear'
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const nums = (v: unknown, n: number): number[] => {
  if (!Array.isArray(v) || v.length !== n || !v.every((x) => typeof x === 'number' && Number.isFinite(x))) throw new Error('bad weather data')
  return v as number[]
}

/** Validates a daily answer: felt temperature = mean of max and min, rain = likely (forecast) or at least 1 mm. */
export function parseDaily(json: unknown): Omit<TripDayWeather, 'source'>[] {
  const d = isObj(json) && isObj(json.daily) ? json.daily : undefined
  if (!d || !Array.isArray(d.time) || !d.time.every((t) => typeof t === 'string')) throw new Error('bad weather data')
  const n = d.time.length
  const [max, min, sum] = [nums(d.apparent_temperature_max, n), nums(d.apparent_temperature_min, n), nums(d.precipitation_sum, n)]
  const prob = d.precipitation_probability_max === undefined ? undefined : nums(d.precipitation_probability_max, n)
  return (d.time as string[]).map((date, i) => ({
    date,
    feelsLike: Math.round((max[i]! + min[i]!) / 2),
    rain: sum[i]! >= RAIN_MM || (prob?.[i] ?? 0) >= RAIN_PROBABILITY,
  }))
}

const daily = (host: string, place: { lat: number; lon: number }, from: string, to: string, extra = '') =>
  getJson(
    `${host}?${new URLSearchParams({
      latitude: String(place.lat),
      longitude: String(place.lon),
      start_date: from,
      end_date: to,
      daily: `apparent_temperature_max,apparent_temperature_min,precipitation_sum${extra}`,
      timezone: 'auto',
    })}`,
  ).then(parseDaily)

/** Weather for each trip day: the forecast where it reaches, last year's weather (365 days back) beyond. */
export async function fetchTripWeather(place: { lat: number; lon: number }, start: string, end: string, today: string): Promise<TripDayWeather[]> {
  const lastForecastDay = addDays(today, FORECAST_DAYS - 1)
  const result: TripDayWeather[] = []
  if (start <= lastForecastDay) {
    const to = end < lastForecastDay ? end : lastForecastDay
    for (const d of await daily(FORECAST, place, start < today ? today : start, to, ',precipitation_probability_max')) result.push({ ...d, source: 'forecast' })
  }
  if (end > lastForecastDay) {
    const from = start > lastForecastDay ? start : addDays(lastForecastDay, 1)
    const past = await daily(ARCHIVE, place, addDays(from, -365), addDays(end, -365))
    past.forEach((d, i) => result.push({ ...d, date: addDays(from, i), source: 'lastYear' }))
  }
  return result
}

/** True when a real forecast now replaces last year's weather and differs clearly on some day. */
export function forecastChanged(stored: TripDayWeather[], fresh: TripDayWeather[]): boolean {
  return fresh.some((f) => {
    const old = stored.find((s) => s.date === f.date)
    return f.source === 'forecast' && old?.source === 'lastYear' && (Math.abs(f.feelsLike - old.feelsLike) >= CHANGED_DEGREES || f.rain !== old.rain)
  })
}
