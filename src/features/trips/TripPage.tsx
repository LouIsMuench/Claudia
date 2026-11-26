import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { db } from '../../db/db'
import { settingsRepo, tripsRepo } from '../../db/repositories'
import { shuffle, type Locks } from '../../engine/recommend'
import { planTrip } from '../../engine/trip'
import type { Pieces } from '../../engine/types'
import { dayLabel, daysFromTo, localDay } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import { fetchTripWeather, type TripDayWeather } from '../../services/weather/tripWeather'
import { notifications } from '../../platform'
import type { Id, Trip } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { Cutout } from '../../ui/Cutout'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { Page } from '../../ui/Page'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { PlacePicker } from '../today/PlacePicker'
import { loadEngine, piecesKey, toOutfitItems } from './suggest'

const clock = () => Date.now()
/** at most this many days per trip, so a typo in the year cannot plan hundreds of outfits */
const MAX_TRIP_DAYS = 30
const SLOTS = ['top', 'bottom', 'onepiece', 'shoes', 'layer'] as const
const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'
const input = 'min-h-12 rounded-full border border-border bg-surface px-4'

interface DraftOutfit {
  date: string
  occasion: Id
  pieces?: Pieces
  /** piece ids kept by "Anderes" (lock like in Kombinieren) */
  locked: Id[]
}

const weatherText = (w: TripDayWeather | undefined) =>
  w ? `${w.feelsLike} °C gefühlt${w.rain ? ', Regen' : ''}${w.source === 'lastYear' ? ' (wie letztes Jahr)' : ''}` : 'Wetter unbekannt'

/** Create or edit a trip (Phase 7.8): Claudia suggests outfits per day, she swaps outfits or pieces and saves them as plans. */
export function TripPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const [today] = useState(() => localDay(clock()))
  const [trip, setTrip] = useState<Pick<Trip, 'name' | 'place' | 'start' | 'end' | 'outfitsPerDay' | 'occasions'>>({
    name: '',
    place: { name: '', lat: 0, lon: 0 },
    start: '',
    end: '',
    outfitsPerDay: 1,
    occasions: ['alltag'],
  })
  const [outfits, setOutfits] = useState<DraftOutfit[]>()
  const [weather, setWeather] = useState<TripDayWeather[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [confirmDelete, setConfirmDelete] = useState(false)
  /** Phase 7.12: before the system asks for notifications, Claudia explains why */
  const [askNotify, setAskNotify] = useState(false)

  // editing: the saved trip and its outfits
  useEffect(() => {
    if (!id) return
    void (async () => {
      const [saved, plans, items] = await Promise.all([db.trips.get(id), db.plans.where('tripId').equals(id).sortBy('date'), db.items.toArray()])
      if (!saved) return
      const byId = new Map(items.map((i) => [i.id, i]))
      setTrip(saved)
      setWeather(saved.weather ?? [])
      setOutfits(plans.map((p) => ({ date: p.date, occasion: p.occasion ?? saved.occasions[0]!, pieces: resolveOutfit(p.items, byId).pieces, locked: [] })))
    })()
  }, [id])

  const days = trip.start && trip.end ? daysFromTo(trip.start, trip.end, MAX_TRIP_DAYS) : []
  const ready = !!trip.place.name && days.length > 0
  const weatherOf = (date: string) => weather.find((w) => w.date === date)

  const suggest = async () => {
    setBusy(true)
    setError(undefined)
    let w: TripDayWeather[] = []
    try {
      w = await fetchTripWeather(trip.place, trip.start, days.at(-1)!, today)
    } catch {
      setError('Das Wetter am Ziel konnte ich gerade nicht laden – ich plane erst mal ohne. Versuch es später noch einmal.')
    }
    const { items, ctx } = await loadEngine(db, clock())
    const plan = planTrip(
      items,
      days.map((date) => ({ date, weather: w.find((x) => x.date === date), occasions: trip.occasions })),
      ctx,
    )
    setWeather(w)
    setOutfits(plan.map((p) => ({ date: p.date, occasion: p.occasion, pieces: p.suggestion?.pieces, locked: [] })))
    setBusy(false)
  }

  /** "Anderes" or a new occasion: a new outfit for that slot that keeps the locked pieces. */
  const reroll = async (index: number, occasion: Id) => {
    const o = outfits![index]!
    const { items, ctx } = await loadEngine(db, clock())
    const locks: Locks = Object.fromEntries(SLOTS.flatMap((s) => (o.pieces?.[s] && o.locked.includes(o.pieces[s].id) ? [[s, o.pieces[s].id]] : [])))
    const taken = new Set(outfits!.flatMap((x) => (x.pieces ? [piecesKey(x.pieces)] : [])))
    let next: Pieces | undefined
    // shuffle picks at random among the best: a few tries to find one that is not already planned
    for (let t = 0; t < 8 && (!next || taken.has(piecesKey(next))); t++) next = shuffle(items, { ...ctx, occasion, weather: weatherOf(o.date) }, locks, Math.random)
    setOutfits((list) => list?.map((x, i) => (i === index ? { ...x, occasion, pieces: next ?? x.pieces } : x)))
  }

  const toggleLock = (index: number, pieceId: Id) =>
    setOutfits((list) =>
      list?.map((x, i) => (i === index ? { ...x, locked: x.locked.includes(pieceId) ? x.locked.filter((l) => l !== pieceId) : [...x.locked, pieceId] } : x)),
    )

  /** The first save asks for notifications (APK only), with an explanation first; a no keeps the cards on "Heute". */
  const onSave = async () => {
    if (!askNotify && !(await settingsRepo(db).get<boolean>('notificationsDeclined')) && (await notifications.status()) === 'prompt') return setAskNotify(true)
    await save()
  }

  const save = async () => {
    const template = await settingsRepo(db).get<unknown>('packTemplate')
    const pack = Array.isArray(template) ? template.filter((t): t is string => typeof t === 'string') : []
    await tripsRepo(db).save(
      { ...trip, ...(id ? { id } : {}), end: days.at(-1)!, name: trip.name.trim() || trip.place.name, weather },
      // dates changed after the suggestion: only the days still in the trip
      outfits!.flatMap((o) => (o.pieces && days.includes(o.date) ? [{ date: o.date, occasion: o.occasion, items: toOutfitItems(o.pieces) }] : [])),
      pack,
      clock(),
    )
    void navigate(`/kalender?tag=${trip.start}`, { replace: true })
  }

  return (
    <Page title={id ? 'Reise bearbeiten' : 'Neue Reise'} back="/kalender">
      <div className="flex flex-col gap-5 px-4 pb-8">
        {id && (
          <Link to={`/kalender/reise/${id}/packliste`} className={`${btn} bg-accent text-on-accent shadow-soft`}>
            Packliste
          </Link>
        )}
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Wohin?</h2>
          {trip.place.name ? (
            <div className="flex items-center gap-2">
              <MaterialIcon name="location_on" className="size-5 text-accent" />
              <span className="flex-1 font-medium">{trip.place.name}</span>
              <button type="button" onClick={() => setTrip((t) => ({ ...t, place: { name: '', lat: 0, lon: 0 } }))} className="min-h-11 px-3 text-sm text-accent">
                Ändern
              </button>
            </div>
          ) : (
            <PlacePicker placeholder="Reiseziel suchen, z. B. Lissabon" onPick={(p) => setTrip((t) => ({ ...t, place: { name: p.name, lat: p.lat, lon: p.lon }, name: t.name || p.name }))} />
          )}
          <label className="flex flex-col gap-1">
            <span className="text-sm text-muted">Name der Reise</span>
            <input value={trip.name} onChange={(e) => setTrip((t) => ({ ...t, name: e.target.value }))} placeholder={trip.place.name || 'z. B. Lissabon mit Lena'} className={input} />
          </label>
          <div className="flex gap-2">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm text-muted">Von</span>
              <input type="date" min={today} value={trip.start} onChange={(e) => setTrip((t) => ({ ...t, start: e.target.value, end: t.end && t.end >= e.target.value ? t.end : e.target.value }))} className={input} />
            </label>
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-sm text-muted">Bis</span>
              <input type="date" min={trip.start || today} value={trip.end} onChange={(e) => setTrip((t) => ({ ...t, end: e.target.value }))} className={input} />
            </label>
          </div>
          {trip.start && trip.end && daysFromTo(trip.start, trip.end, MAX_TRIP_DAYS + 1).length > MAX_TRIP_DAYS && (
            <p className="text-sm text-muted">Ich plane höchstens {MAX_TRIP_DAYS} Tage.</p>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted">Outfits pro Tag</span>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <Chip
                  key={n}
                  selected={trip.outfitsPerDay === n}
                  onClick={() => setTrip((t) => ({ ...t, outfitsPerDay: n, occasions: Array.from({ length: n }, (_, i) => t.occasions[i] ?? t.occasions[0]!) }))}
                >
                  {n}
                </Chip>
              ))}
            </div>
            {trip.occasions.map((occ, i) => (
              <label key={i} className="flex items-center gap-2">
                <span className="w-24 text-sm">{trip.outfitsPerDay > 1 ? `${i + 1}. Outfit` : 'Anlass'}</span>
                <select
                  value={occ}
                  onChange={(e) => setTrip((t) => ({ ...t, occasions: t.occasions.map((o, j) => (j === i ? e.target.value : o)) }))}
                  className={`${input} flex-1`}
                >
                  {occasions?.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button type="button" disabled={!ready || busy} onClick={() => void suggest()} className={`${btn} ${outfits ? 'border border-border bg-surface' : 'bg-accent text-on-accent shadow-soft'}`}>
            {busy ? 'Claudia plant …' : outfits ? 'Neu vorschlagen' : 'Outfits vorschlagen'}
          </button>
          {error && <p className="text-sm text-muted">{error}</p>}
        </section>

        {outfits && (
          <section className="flex flex-col gap-4">
            {days.map((date) => (
              <div key={date} className="flex flex-col gap-2">
                <h3 className="font-semibold">
                  {dayLabel(date)} <span className="text-sm font-normal text-muted">· {weatherText(weatherOf(date))}</span>
                </h3>
                {outfits.map((o, index) =>
                  o.date !== date ? null : (
                    <div key={index} className="flex flex-col gap-2 rounded-card bg-surface p-3 shadow-soft">
                      <div className="flex items-center gap-2">
                        <select value={o.occasion} onChange={(e) => void reroll(index, e.target.value)} aria-label="Anlass" className={`${input} min-h-11 flex-1 text-sm`}>
                          {occasions?.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.label}
                            </option>
                          ))}
                        </select>
                        <button type="button" onClick={() => void reroll(index, o.occasion)} className="flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium active:bg-surface-2">
                          <MaterialIcon name="shuffle" className="size-5" /> Anderes
                        </button>
                      </div>
                      {o.pieces ? (
                        <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
                          {SLOTS.flatMap((s) => (o.pieces?.[s] ? [o.pieces[s]] : [])).map((item) => {
                            const locked = o.locked.includes(item.id)
                            return (
                              <li key={item.id} className="relative shrink-0">
                                <button type="button" aria-pressed={locked} aria-label={`${CATEGORY_LABELS[item.category]} festhalten`} onClick={() => toggleLock(index, item.id)}>
                                  <Cutout imageId={item.thumbnailId} alt={CATEGORY_LABELS[item.category]} className={`size-20 ${locked ? 'ring-2 ring-accent' : ''}`} />
                                  {locked && <MaterialIcon name="lock" className="absolute top-1 right-1 size-5 text-accent" />}
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted">Dafür finde ich in deinem Schrank nichts Passendes.</p>
                      )}
                    </div>
                  ),
                )}
              </div>
            ))}
            <p className="text-center text-xs text-muted">Tipp auf ein Teil, um es festzuhalten. „Anderes“ tauscht den Rest.</p>
            {askNotify ? (
              <div className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-soft">
                <p>
                  Soll ich dich erinnern? Eine Woche vorher ans Waschen und am Abend vor der Abreise ans Packen. Dafür fragt dein Handy gleich, ob Claudia
                  Benachrichtigungen schicken darf.
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void notifications.request().finally(() => void save())} className={`${btn} bg-accent text-on-accent shadow-soft`}>
                    Ja, erinnern
                  </button>
                  <button type="button" onClick={() => void settingsRepo(db).set('notificationsDeclined', true).then(save)} className={`${btn} border border-border bg-surface`}>
                    Nein danke
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" disabled={!outfits.some((o) => o.pieces)} onClick={() => void onSave()} className={`${btn} bg-accent text-on-accent shadow-soft`}>
                {id ? 'Änderungen speichern' : 'Übernehmen – in den Kalender'}
              </button>
            )}
          </section>
        )}

        {id && (
          <button
            type="button"
            onClick={() => (confirmDelete ? void tripsRepo(db).remove(id).then(() => navigate('/kalender', { replace: true })) : setConfirmDelete(true))}
            className="min-h-11 rounded-full text-sm text-muted active:bg-surface-2"
          >
            {confirmDelete ? 'Reise und ihre Outfits wirklich löschen? Nochmal tippen' : 'Reise löschen'}
          </button>
        )}
      </div>
    </Page>
  )
}
