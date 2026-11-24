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
  const [open, setOpen] = useState(false)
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
    <section className="mx-4 mb-3 shrink-0 rounded-card bg-surface px-4 py-2 shadow-soft">
      {forecast && label ? (
        <>
          <div className="flex items-center gap-3">
            <span className="text-3xl" aria-hidden="true">
              {label.icon}
            </span>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-h-11 flex-1 text-left">
              <span className="text-2xl font-semibold tracking-tight">{deg(forecast.current.temp)}</span>
              <span className="ml-2 text-sm text-muted">
                gefühlt {deg(forecast.current.feelsLike)} · 💧 {forecast.current.precipProbability} % {open ? '▴' : '▾'}
              </span>
            </button>
            <button type="button" onClick={() => setPicking(true)} className="min-h-11 max-w-[35%] truncate text-sm text-muted" aria-label={`Ort ändern, aktuell ${place.name}`}>
              📍 {place.name}
            </button>
          </div>
          {open && (
            <>
              <p className="text-sm text-muted">
                {label.text} · {deg(forecast.today.min)} bis {deg(forecast.today.max)} · Wind {Math.round(forecast.current.wind)} km/h
              </p>
              <ol className="mt-2 mb-1 flex justify-between text-center text-xs text-muted">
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
            </>
          )}
          {stale && <p className="pb-1 text-xs text-muted">Stand: {stamp(forecast.fetchedAt)} Uhr – {error}</p>}
        </>
      ) : (
        <div className="flex min-h-11 items-center justify-between gap-2 text-sm text-muted">
          <span>{error ?? 'Wetter wird geladen …'}</span>
          <button type="button" onClick={() => setPicking(true)} className="min-h-11 shrink-0">
            📍 {place.name}
          </button>
        </div>
      )}
    </section>
  )
}
