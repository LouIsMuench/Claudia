import { useState } from 'react'
import { Link } from 'react-router'
import { weatherLabel, type Place } from '../../services/weather/openMeteo'
import { Chip } from '../../ui/Chip'
import { weatherHints, type TargetKind } from './dayWeather'
import { PlacePicker } from './PlacePicker'
import { setDayTarget, setHome, setUni, type useWeather } from './useWeather'

const stamp = (ts: number) =>
  new Date(ts).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
const deg = (n: number) => `${Math.round(n)}°`

const PICKER_TEXT: Record<TargetKind, { title: string; text: string }> = {
  home: { title: 'Wo bist du zu Hause?', text: 'Dann weiß ich, wie warm es wird und ob es regnet.' },
  uni: { title: 'Wo ist deine Uni?', text: 'Ich merke mir den Ort. Danach reicht ein Tipp auf „Uni“.' },
  temp: { title: 'Wo bist du heute?', text: 'Gilt nur für heute – morgen plane ich wieder für Zuhause.' },
}

export function WeatherCard({ weather }: { weather: ReturnType<typeof useWeather> }) {
  const { place: home, uni, kind, shown, dest, forecast, homeForecast, destForecast, stale, error } = weather
  const [picking, setPicking] = useState<TargetKind>()
  const [choosing, setChoosing] = useState(false)
  const [open, setOpen] = useState(false)
  if (home === undefined) return null

  const pickerFor = !home ? 'home' : picking
  if (pickerFor) {
    const onPick = async (p: Place) => {
      if (pickerFor === 'home') await setHome(p)
      else if (pickerFor === 'uni') {
        await setUni(p)
        await setDayTarget('uni')
      } else await setDayTarget('temp', p)
      setPicking(undefined)
      setChoosing(false)
    }
    return (
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-1 font-semibold">{PICKER_TEXT[pickerFor].title}</h2>
        <p className="mb-3 text-sm text-muted">{PICKER_TEXT[pickerFor].text}</p>
        <PlacePicker onPick={onPick} />
        {picking && (
          <button type="button" onClick={() => setPicking(undefined)} className="mt-2 min-h-11 text-sm text-muted">
            Abbrechen
          </button>
        )}
      </section>
    )
  }

  const choose = async (k: TargetKind) => {
    if ((k === 'uni' && !uni) || k === 'temp') return setPicking(k)
    await setDayTarget(k)
    setChoosing(false)
  }

  const destName = kind === 'uni' ? 'Uni' : (dest?.name ?? '')
  const placeButton = (
    <button
      type="button"
      onClick={() => setChoosing((c) => !c)}
      aria-expanded={choosing}
      className="min-h-11 max-w-[35%] shrink-0 truncate text-sm text-muted"
      aria-label={`Ziel für heute ändern, aktuell ${kind === 'home' ? 'Zuhause' : destName}`}
    >
      {kind === 'home' ? '🏠 Zuhause' : kind === 'uni' ? '🎓 Uni' : `📍 ${destName}`}
    </button>
  )

  const spots = [
    ...(homeForecast ? [{ where: 'zu Hause', forecast: homeForecast }] : []),
    ...(dest && destForecast ? [{ where: kind === 'uni' ? 'an der Uni' : `in ${dest.name}`, forecast: destForecast }] : []),
  ]
  const hints = weatherHints(spots)
  const label = forecast && weatherLabel(forecast.current.code)

  return (
    <section className="mx-4 mb-3 shrink-0 rounded-card bg-surface px-4 py-2 shadow-soft" aria-label={`Wetter für ${shown?.name ?? ''}`}>
      {forecast && label ? (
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
          {placeButton}
        </div>
      ) : (
        <div className="flex min-h-11 items-center justify-between gap-2 text-sm text-muted">
          <span>{error ?? 'Wetter wird geladen …'}</span>
          {placeButton}
        </div>
      )}

      {choosing && (
        <div className="py-2">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            <Chip selected={kind === 'home'} onClick={() => void choose('home')}>
              🏠 Zuhause
            </Chip>
            <Chip selected={kind === 'uni'} onClick={() => void choose('uni')}>
              🎓 Uni
            </Chip>
            <Chip selected={kind === 'temp'} onClick={() => void choose('temp')}>
              {kind === 'temp' ? `📍 ${destName} ändern` : '📍 Anderer Ort'}
            </Chip>
          </div>
          <p className="text-xs text-muted">
            Ein anderer Ort gilt nur heute.{' '}
            <Link to="/mehr/einstellungen" className="underline">
              Zuhause und Uni ändern
            </Link>
          </p>
        </div>
      )}

      {forecast && label && open && (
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

      {dest && homeForecast && destForecast && (
        <p className="text-xs text-muted">
          Zuhause gefühlt {deg(homeForecast.feelsLike)} · {destName} {deg(destForecast.feelsLike)} – ich plane für den kälteren Ort.
        </p>
      )}
      {hints.map((h) => (
        <p key={h} className="py-0.5 text-sm">
          {h}
        </p>
      ))}
      {stale && forecast && <p className="pb-1 text-xs text-muted">Stand: {stamp(forecast.fetchedAt)} Uhr – {error}</p>}
    </section>
  )
}
