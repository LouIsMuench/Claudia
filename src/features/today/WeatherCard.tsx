import { useState } from 'react'
import { weatherLabel } from '../../services/weather/openMeteo'
import { PlacePicker } from './PlacePicker'
import type { useWeather } from './useWeather'

const stamp = (ts: number) =>
  new Date(ts).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
const deg = (n: number) => `${Math.round(n)}°`

export function WeatherCard({ weather }: { weather: ReturnType<typeof useWeather> }) {
  const { place, forecast, stale, error } = weather
  const [picking, setPicking] = useState(false)
  if (place === undefined) return null

  if (!place || picking) {
    return (
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-1 font-semibold">Wo bist du heute?</h2>
        <p className="mb-3 text-sm text-muted">Dann weiß ich, wie warm es wird und ob es regnet.</p>
        <PlacePicker onDone={() => setPicking(false)} />
        {picking && (
          <button type="button" onClick={() => setPicking(false)} className="mt-2 min-h-11 text-sm text-muted">
            Abbrechen
          </button>
        )}
      </section>
    )
  }

  const label = forecast && weatherLabel(forecast.current.code)
  return (
    <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
      <button type="button" onClick={() => setPicking(true)} className="-my-2 min-h-11 text-sm text-muted" aria-label={`Ort ändern, aktuell ${place.name}`}>
        📍 {place.name} · ändern
      </button>
      {forecast && label ? (
        <>
          <div className="mt-1 flex items-center gap-3">
            <span className="text-4xl" aria-hidden="true">
              {label.icon}
            </span>
            <div className="flex-1">
              <p className="text-3xl font-semibold tracking-tight">{deg(forecast.current.temp)}</p>
              <p className="text-sm text-muted">
                {label.text} · gefühlt {deg(forecast.current.feelsLike)}
              </p>
            </div>
            <div className="text-right text-sm text-muted">
              <p>
                {deg(forecast.today.min)} / {deg(forecast.today.max)}
              </p>
              <p>💧 {forecast.current.precipProbability} %</p>
              <p>💨 {Math.round(forecast.current.wind)} km/h</p>
            </div>
          </div>
          <ol className="mt-3 flex justify-between text-center text-xs text-muted">
            {forecast.hours
              .filter((_, i) => i % 3 === 0)
              .map((h) => (
                <li key={h.time} className="flex flex-col items-center gap-0.5">
                  <span>{new Date(h.time).getHours()} Uhr</span>
                  <span className="text-base" aria-hidden="true">
                    {weatherLabel(h.code).icon}
                  </span>
                  <span className="font-medium text-text">{deg(h.feelsLike)}</span>
                  {h.precipProbability >= 30 && <span>{h.precipProbability} %</span>}
                </li>
              ))}
          </ol>
          {stale && <p className="mt-3 text-xs text-muted">Stand: {stamp(forecast.fetchedAt)} Uhr – {error}</p>}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">{error ?? 'Wetter wird geladen …'}</p>
      )}
    </section>
  )
}
