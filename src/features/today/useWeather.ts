import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { fetchForecast, type Forecast, type Place } from '../../services/weather/openMeteo'
import { useSetting } from '../settings/useSetting'

const HOUR = 3_600_000

/** settings 'weather': last forecast for a place (device-only, not in backups). */
export interface WeatherCache {
  place: Place
  forecast: Forecast
}

const samePlace = (a: Place, b: Place) => a.lat === b.lat && a.lon === b.lon

/**
 * Forecast for the chosen place, cached 1 h. If a refresh fails, the last forecast stays visible (`stale`).
 * `place` is undefined while loading, null if none is set yet.
 */
export function useWeather() {
  const place = useSetting<Place>('location')
  const cache = useSetting<WeatherCache>('weather')
  const [error, setError] = useState<string>()
  const [tick, setTick] = useState(0)

  // retry when the network returns or the app comes back to the foreground
  useEffect(() => {
    const retry = () => document.visibilityState === 'visible' && setTick((t) => t + 1)
    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', retry)
    return () => {
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', retry)
    }
  }, [])

  const forecast = place && cache && samePlace(cache.place, place) ? cache.forecast : undefined

  useEffect(() => {
    if (!place || cache === undefined) return
    if (cache && samePlace(cache.place, place) && Date.now() - cache.forecast.fetchedAt < HOUR) return
    let cancelled = false
    fetchForecast(place, Date.now())
      .then(async (f) => {
        if (cancelled) return
        setError(undefined)
        await settingsRepo(db).set('weather', { place, forecast: f } satisfies WeatherCache)
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      cancelled = true
    }
  }, [place, cache, tick])

  // a failed refresh leaves the last forecast on screen, marked with its time
  return { place, forecast, stale: !!forecast && !!error, error }
}

export const setPlace = (place: Place) => settingsRepo(db).set('location', place)
