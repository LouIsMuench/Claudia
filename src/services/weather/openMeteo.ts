import { OfflineError } from '../../lib/errors'
import type { SymbolName } from '../../ui/MaterialIcon'

// Open-Meteo, no key. Docs read and endpoints probed 2026-11-24: CORS '*', `precipitation_probability`
// works under `current`, hourly `uv_index` (probed 2026-11-25), `timeformat=unixtime` gives epoch seconds, geocoding omits `results` when nothing matches.

const FORECAST = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search'

export interface Place {
  name: string
  /** e.g. "Bayern, Deutschland"; empty for the device location */
  region: string
  lat: number
  lon: number
}

export interface HourForecast {
  time: number
  feelsLike: number
  precipProbability: number
  code: number
  /** UV index; missing values count as 0 */
  uv: number
}

export interface Forecast {
  fetchedAt: number
  current: { temp: number; feelsLike: number; code: number; wind: number; precipProbability: number }
  today: { min: number; max: number }
  /** Next 12 hours, also shown as the day's course. */
  hours: HourForecast[]
  /** Engine input: mean felt temperature over the next 12 hours, rounded. */
  feelsLike: number
  /** Engine input: rain likely (≥ 50 %) or falling now within the next 12 hours. */
  rain: boolean
  /** Highest UV index within the next 12 hours. */
  uvMax: number
}

const WINDOW_HOURS = 12
const RAIN_PROBABILITY = 50

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const num = (v: unknown): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('bad weather data')
  return v
}
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map(num) : [])

export async function getJson(url: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url)
  } catch {
    throw new OfflineError('Kein Internet – ich zeige dir das zuletzt geladene Wetter.')
  }
  if (!res.ok) throw new Error('Das Wetter ist gerade nicht abrufbar. Versuch es später noch einmal.')
  return res.json()
}

/** Validates the raw API answer and derives the engine inputs. Throws on unexpected shapes. */
export function parseForecast(json: unknown, now: number): Forecast {
  if (!isObj(json) || !isObj(json.current) || !isObj(json.hourly) || !isObj(json.daily)) throw new Error('bad weather data')
  const c = json.current
  const h = json.hourly
  const times = nums(h.time).map((t) => t * 1000)
  const feels = nums(h.apparent_temperature)
  const probs = nums(h.precipitation_probability)
  const codes = nums(h.weather_code)
  // UV may be null for single hours; that is no reason to drop the whole forecast
  const uvs = Array.isArray(h.uv_index) ? (h.uv_index as unknown[]).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)) : []
  const hourStart = now - (now % 3_600_000)
  const hours: HourForecast[] = times
    .map((time, i) => ({ time, feelsLike: feels[i]!, precipProbability: probs[i] ?? 0, code: codes[i] ?? 0, uv: uvs[i] ?? 0 }))
    .filter((x) => x.time >= hourStart && x.feelsLike !== undefined)
    .slice(0, WINDOW_HOURS)
  const current = {
    temp: num(c.temperature_2m),
    feelsLike: num(c.apparent_temperature),
    code: num(c.weather_code),
    wind: num(c.wind_speed_10m),
    precipProbability: num(c.precipitation_probability),
  }
  // the hourly window is never empty with forecast_days=2; the current values are the fallback anyway
  const window = hours.length ? hours : [{ time: now, feelsLike: current.feelsLike, precipProbability: current.precipProbability, code: current.code, uv: 0 }]
  return {
    fetchedAt: now,
    current,
    today: { min: num(nums(json.daily.temperature_2m_min)[0]), max: num(nums(json.daily.temperature_2m_max)[0]) },
    hours,
    feelsLike: Math.round(window.reduce((s, x) => s + x.feelsLike, 0) / window.length),
    rain: window.some((x) => x.precipProbability >= RAIN_PROBABILITY || isRainCode(x.code)) || num(c.precipitation) > 0,
    uvMax: Math.max(...window.map((x) => x.uv)),
  }
}

export async function fetchForecast(place: Pick<Place, 'lat' | 'lon'>, now: number): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: 'temperature_2m,apparent_temperature,precipitation,precipitation_probability,weather_code,wind_speed_10m',
    hourly: 'apparent_temperature,precipitation_probability,weather_code,uv_index',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '2',
    timeformat: 'unixtime',
  })
  return parseForecast(await getJson(`${FORECAST}?${params}`), now)
}

export function parsePlaces(json: unknown): Place[] {
  const results = isObj(json) && Array.isArray(json.results) ? json.results : []
  return results.filter(isObj).flatMap((r) => {
    if (typeof r.name !== 'string' || typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return []
    const region = [r.admin1, r.country].filter((x): x is string => typeof x === 'string' && x !== r.name).join(', ')
    return [{ name: r.name, region, lat: r.latitude, lon: r.longitude }]
  })
}

/** City search; fewer than 2 characters never match, so we do not ask. */
export async function searchPlaces(name: string): Promise<Place[]> {
  if (name.trim().length < 2) return []
  const params = new URLSearchParams({ name: name.trim(), count: '6', language: 'de', format: 'json' })
  return parsePlaces(await getJson(`${GEOCODING}?${params}`))
}

export const isRainCode = (code: number) => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95

/** WMO weather code → short German label and an emoji as icon. */
export function weatherLabel(code: number): { text: string; icon: SymbolName } {
  if (code === 0) return { text: 'Klar', icon: 'clear_day' }
  if (code <= 2) return { text: 'Leicht bewölkt', icon: 'partly_cloudy_day' }
  if (code === 3) return { text: 'Bedeckt', icon: 'cloud' }
  if (code === 45 || code === 48) return { text: 'Nebel', icon: 'foggy' }
  if (code >= 51 && code <= 57) return { text: 'Nieselregen', icon: 'rainy_light' }
  if (code >= 61 && code <= 67) return { text: 'Regen', icon: 'rainy' }
  if (code >= 71 && code <= 77) return { text: 'Schnee', icon: 'weather_snowy' }
  if (code >= 80 && code <= 82) return { text: 'Regenschauer', icon: 'rainy' }
  if (code === 85 || code === 86) return { text: 'Schneeschauer', icon: 'weather_snowy' }
  if (code >= 95) return { text: 'Gewitter', icon: 'thunderstorm' }
  return { text: 'Wechselhaft', icon: 'partly_cloudy_day' }
}
