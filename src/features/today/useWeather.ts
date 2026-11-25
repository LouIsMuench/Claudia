import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { localDay } from '../../lib/format'
import { fetchForecast, type Forecast, type Place } from '../../services/weather/openMeteo'
import { useSetting } from '../settings/useSetting'
import { activeTarget, dayWeather, type DayTarget, type TargetKind } from './dayWeather'

const HOUR = 3_600_000
const MAX_CACHED = 4
const clock = () => Date.now()

/** One entry of settings 'weather': the last forecast for a place (device-only, not in backups). */
export interface WeatherCache {
  place: Place
  forecast: Forecast
}

/** places being loaded right now, so a re-render does not ask twice */
const inflight = new Set<string>()
const key = (p: Place) => `${p.lat},${p.lon}`
const samePlace = (a: Place, b: Place) => a.lat === b.lat && a.lon === b.lon
// older versions stored a single object without UV; that is simply refetched
const entries = (v: unknown): WeatherCache[] => (Array.isArray(v) ? (v as WeatherCache[]) : [])
const cached = (cache: WeatherCache[], place: Place | undefined) => (place ? cache.find((c) => samePlace(c.place, place))?.forecast : undefined)

/** Stores a forecast next to the others; read and write in one transaction so two loads do not overwrite each other. */
const saveForecast = (place: Place, forecast: Forecast) =>
  db.transaction('rw', db.settings, async () => {
    const rest = entries(await settingsRepo(db).get('weather')).filter((c) => !samePlace(c.place, place))
    await settingsRepo(db).set('weather', [{ place, forecast }, ...rest].slice(0, MAX_CACHED))
  })

/**
 * Weather for home and, if one is set for today, the destination (Uni or a one-time place). Each forecast is cached 1 h;
 * if a refresh fails, the last one stays visible (`stale`). `home` is undefined while loading, null if none is set yet.
 */
export function useWeather() {
  const home = useSetting<Place>('location')
  const uni = useSetting<Place>('uniPlace')
  const rawTarget = useSetting<DayTarget>('dayTarget')
  const rawCache = useSetting<unknown>('weather')
  const [error, setError] = useState<string>()
  const [tick, setTick] = useState(0)
  const [today, setToday] = useState(() => localDay(Date.now()))

  // retry when the network returns or the app comes back to the foreground (also picks up a new day)
  useEffect(() => {
    const retry = () => {
      if (document.visibilityState !== 'visible') return
      setTick((t) => t + 1)
      setToday(localDay(Date.now()))
    }
    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', retry)
    return () => {
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', retry)
    }
  }, [])

  const target = activeTarget(rawTarget, today)
  const kind: TargetKind = target?.kind === 'uni' && uni ? 'uni' : target?.kind === 'temp' ? 'temp' : 'home'
  const dest = kind === 'uni' ? uni! : kind === 'temp' ? target!.place! : undefined
  const cache = entries(rawCache)
  const homeForecast = cached(cache, home ?? undefined)
  const destForecast = cached(cache, dest)
  const loading = rawCache === undefined

  useEffect(() => {
    if (loading) return
    const now = clock()
    const due = [home, dest].filter((p): p is Place => !!p && !inflight.has(key(p)) && !(cached(cache, p) && now - cached(cache, p)!.fetchedAt < HOUR))
    for (const p of due) {
      inflight.add(key(p))
      fetchForecast(p, now)
        .then(async (f) => {
          setError(undefined)
          await saveForecast(p, f)
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
        .finally(() => inflight.delete(key(p)))
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- cache, dest and loading derive from these
  }, [home, uni, rawTarget, rawCache, tick])

  const forecast = dest ? destForecast : homeForecast
  return {
    /** home place: undefined while loading, null if not set */
    place: home,
    uni,
    kind,
    /** the place shown in the card: destination if set, else home */
    shown: dest ?? home ?? undefined,
    dest,
    forecast,
    homeForecast,
    destForecast,
    /** engine input for the day (colder place, rain at either) */
    day: dayWeather(homeForecast, destForecast),
    /** waiting for a forecast that is still loading */
    pending: !!home && (!homeForecast || (!!dest && !destForecast)) && !error,
    stale: !!forecast && !!error,
    error,
  }
}

export const setHome = (place: Place) => settingsRepo(db).set('location', place)
export const setUni = (place: Place) => settingsRepo(db).set('uniPlace', place)
export const setDayTarget = (kind: TargetKind, place?: Place) =>
  kind === 'home' ? db.settings.delete('dayTarget') : settingsRepo(db).set('dayTarget', { day: localDay(Date.now()), kind, place } satisfies DayTarget)
