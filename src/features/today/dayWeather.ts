import type { Weather } from '../../engine/types'
import { isRainCode, type Forecast, type Place } from '../../services/weather/openMeteo'
import type { SymbolName } from '../../ui/MaterialIcon'

/** Hourly rain chance from which the card says "Regen möglich" (the engine's rain flag starts at 50 %). */
export const RAIN_HINT_PROBABILITY = 30
/** UV index from which the card reminds of sun cream ("über 3"). */
export const UV_HINT_ABOVE = 3

export type TargetKind = 'home' | 'uni' | 'temp'

/** settings 'dayTarget': where she goes today. Only valid on `day`, so a one-time place is gone tomorrow. */
export interface DayTarget {
  day: string
  kind: 'uni' | 'temp'
  /** the one-time place (kind 'temp') */
  place?: Place
}

/** The target that applies today; an entry from another day counts as "home". */
export function activeTarget(target: DayTarget | null | undefined, today: string): DayTarget | undefined {
  if (!target || target.day !== today) return undefined
  if (target.kind === 'temp' && !target.place) return undefined
  return target
}

/**
 * Engine weather for the day: without a destination the home forecast; with one, dressed for the colder
 * of the two places and rain if it may rain at either (she is outside at both ends of the trip).
 */
export function dayWeather(home: Forecast | undefined, dest: Forecast | undefined): Weather | undefined {
  const all = [home, dest].filter((f): f is Forecast => !!f)
  if (!all.length) return undefined
  return { feelsLike: Math.min(...all.map((f) => f.feelsLike)), rain: all.some((f) => f.rain) }
}

const hour = (ts: number) => new Date(ts).getHours()

/** Short hints under the weather line: rain chance with its first hour, and UV above 3. Names the place ("an der Uni") when there are two. */
export function weatherHints(spots: { where: string; forecast: Forecast }[]): { icon: SymbolName; text: string }[] {
  const hints: { icon: SymbolName; text: string }[] = []
  const named = spots.length > 1
  const at = (where: string) => (named ? ` ${where}` : '')

  const rainNow = spots.find((s) => isRainCode(s.forecast.current.code))
  if (rainNow) hints.push({ icon: 'umbrella', text: `Es regnet gerade${at(rainNow.where)} – nimm einen Schirm mit.` })
  else {
    const first = spots
      .flatMap((s) => s.forecast.hours.filter((h) => h.precipProbability >= RAIN_HINT_PROBABILITY || isRainCode(h.code)).slice(0, 1).map((h) => ({ s, h })))
      .sort((a, b) => a.h.time - b.h.time)[0]
    if (first) {
      const peak = Math.max(...first.s.forecast.hours.map((h) => h.precipProbability))
      hints.push({ icon: 'umbrella', text: `Regen möglich${at(first.s.where)} ab ca. ${hour(first.h.time)} Uhr (bis ${peak} %) – Schirm einpacken.` })
    }
  }

  const sunny = spots.map((s) => ({ s, uv: Math.round(s.forecast.uvMax) })).sort((a, b) => b.uv - a.uv)[0]
  if (sunny && sunny.uv > UV_HINT_ABOVE) hints.push({ icon: 'sunny', text: `UV-Index bis ${sunny.uv}${at(sunny.s.where)} – denk an Sonnencreme.` })
  return hints
}
