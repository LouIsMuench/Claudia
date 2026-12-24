import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { db } from '../../db/db'
import { feedbackRepo, outfitsRepo, plansRepo, wearRepo } from '../../db/repositories'
import { isBelt } from '../../engine/belt'
import { learnPreferences } from '../../engine/preferences'
import { rolesOf } from '../../engine/filters'
import { shuffle, type Locks, type Mode } from '../../engine/recommend'
import { dayLabel, localDay } from '../../lib/format'
import type { Id, Item } from '../../types/domain'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { PlanDayButton } from '../../ui/PlanDayButton'
import { Toast } from '../../ui/Toast'
import { useToast } from '../../ui/useToast'
import { useWeather } from '../today/useWeather'
import { useSetting } from '../settings/useSetting'
import { engineSettings } from '../profile/profile'
import { everydayItems, reservedItemIds } from '../../engine/reserve'
import { tripState } from '../trips/tripState'
import { NOT_WORN_DAYS_DEFAULT } from '../wardrobe/WardrobePage'
import { tryOnLink } from '../tryon/tryOn'
import { Carousel } from './Carousel'
import { FOCUS_PARAM, focusRow } from './focus'
import { LayerRow } from './LayerRow'
import { MaterialIcon } from '../../ui/MaterialIcon'

// module-level so the React purity lint does not mistake event handlers for render code
const clock = () => Date.now()

type Row = 'top' | 'bottom' | 'onepiece' | 'shoes'
/** carousel heights by number of compact rows below (none, "Darüber" or "Gürtel", both) */
const HEIGHTS = {
  shoes: ['h-[15dvh]', 'h-[13dvh]', 'h-[10dvh]'],
  separates: ['h-[22dvh]', 'h-[19dvh]', 'h-[16dvh]'],
  onepiece: ['h-[36dvh]', 'h-[32dvh]', 'h-[32dvh]'],
} as const
const ROWS: Record<Mode, { slot: Row; label: string; plural: string }[]> = {
  separates: [
    { slot: 'top', label: 'Oberteil', plural: 'Oberteile' },
    { slot: 'bottom', label: 'Unterteil', plural: 'Unterteile' },
    { slot: 'shoes', label: 'Schuhe', plural: 'Schuhe' },
  ],
  onepiece: [
    { slot: 'onepiece', label: 'Kleid', plural: 'Kleider' },
    { slot: 'shoes', label: 'Schuhe', plural: 'Schuhe' },
  ],
}

export function CombinePage() {
  const items = useLiveQuery(() => db.items.where('status').equals('active').sortBy('createdAt'))
  // waiting for the wardrobe here lets Combine initialise its rows from it, without an effect
  if (!items) return null
  return <Combine items={items} />
}

function Combine({ items }: { items: Item[] }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // "Outfits mit diesem Teil" from the item detail: this piece starts selected and its row locked
  const focus = items.find((i) => i.id === params.get(FOCUS_PARAM))
  const focusedRow = focus && focusRow(focus)
  const focusedIndex = focusedRow && focusedRow !== 'layer' ? items.filter((i) => rolesOf(i).includes(focusedRow)).findIndex((i) => i.id === focus.id) : -1
  const startRow = focusedIndex >= 0 ? focusedRow : undefined
  const weather = useWeather()
  const notWornDays = useSetting<number>('notWornDays') ?? NOT_WORN_DAYS_DEFAULT
  const [mode, setMode] = useState<Mode>(startRow === 'onepiece' ? 'onepiece' : 'separates')
  const [index, setIndex] = useState<Record<Row, number>>({ top: 0, bottom: 0, onepiece: 0, shoes: 0, ...(startRow ? { [startRow]: focusedIndex } : {}) })
  const [locked, setLocked] = useState<Partial<Record<Row, boolean>>>(startRow ? { [startRow]: true } : {})
  const { toast, say } = useToast()
  const [layer, setLayer] = useState<Id | null>(focus && focusedRow === 'layer' ? focus.id : null)
  const [layerLocked, setLayerLocked] = useState(focusedRow === 'layer')
  const [belt, setBelt] = useState<Id | null>(null)
  const [beltLocked, setBeltLocked] = useState(false)

  const all = items
  // Phase 7.10: trip pieces stay visible here, with a hint; "Mischen" leaves them out unless locked
  const trip = useLiveQuery(() => tripState(db))
  const reserved = trip ? reservedItemIds(trip.trips, trip.plans, localDay(clock())) : new Set<Id>()
  // a zip hoodie is in the top row and in "Darüber"
  const byRole = (role: Row) => all.filter((i) => rolesOf(i).includes(role))
  const lists: Record<Row, Item[]> = { top: byRole('top'), bottom: byRole('bottom'), onepiece: byRole('onepiece'), shoes: byRole('shoes') }
  const rows = ROWS[mode].filter((r) => r.slot !== 'shoes' || lists.shoes.length)
  const selected = (slot: Row) => lists[slot][Math.min(index[slot], lists[slot].length - 1)]
  const missing = rows.find((r) => !lists[r.slot].length)
  const hasDresses = lists.onepiece.length > 0
  const upperId = mode === 'onepiece' ? selected('onepiece')?.id : selected('top')?.id
  const layers = all.filter((i) => i.slot === 'layer' && i.id !== upperId)
  const layerId = layer && layers.some((i) => i.id === layer) ? layer : null
  // the belt row only shows for a bottom with belt loops
  const belts = mode === 'separates' && selected('bottom')?.beltLoops ? all.filter(isBelt) : []
  const beltId = belt && belts.some((i) => i.id === belt) ? belt : null
  const extraRows = (layers.length ? 1 : 0) + (belts.length ? 1 : 0)

  const pieces = () => ({
    ...Object.fromEntries(rows.map((r) => [r.slot, selected(r.slot)?.id])),
    layer: layerId ?? undefined,
    belt: beltId ?? undefined,
  })

  const onMix = async () => {
    const locks: Locks = {
      ...Object.fromEntries(rows.filter((r) => locked[r.slot]).map((r) => [r.slot, selected(r.slot)!.id])),
      ...(layerLocked ? { layer: layerId } : {}),
      ...(beltLocked && belts.length ? { belt: beltId } : {}),
    }
    const ctx = {
      now: clock(),
      weather: weather.day,
      longUnwornDays: notWornDays,
      prefs: learnPreferences(await db.feedback.toArray()),
      ...(await engineSettings(db)),
    }
    const lockedIds = new Set(Object.values(locks))
    const pool = trip ? everydayItems(all, trip.trips, trip.plans, localDay(ctx.now)) : all
    const next = shuffle([...pool, ...all.filter((i) => lockedIds.has(i.id) && !pool.includes(i))], ctx, locks, Math.random, mode)
    if (!next) return say('Dazu finde ich gerade keine passende Kombi.')
    setLayer(next.layer?.id ?? null)
    setBelt(next.belt?.id ?? null)
    setIndex((old) => {
      const updated = { ...old }
      for (const r of rows) {
        const id = next[r.slot]?.id
        const i = lists[r.slot].findIndex((x) => x.id === id)
        if (i >= 0) updated[r.slot] = i
      }
      return updated
    })
  }

  const onSave = () => void outfitsRepo(db).save(pieces(), 'manual', clock()).then(() => say('Im Lookbook gespeichert'))
  const onWear = () => {
    const now = clock()
    const ids = Object.values(pieces()).filter((x): x is string => !!x)
    void feedbackRepo(db).add({ itemIds: ids, verdict: 'wearToday', createdAt: now })
    void wearRepo(db).log(ids, localDay(now), now).then(() => say('Viel Spaß heute! Ist eingetragen.'))
  }

  return (
    <Page title="Kombinieren">
      {hasDresses && (
        <div className="mx-4 mb-3 flex rounded-full bg-surface-2 p-1" role="tablist">
          {(['separates', 'onepiece'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-10 flex-1 rounded-full text-sm font-medium ${mode === m ? 'bg-surface shadow-soft' : 'text-muted'}`}
            >
              {m === 'separates' ? 'Ober- & Unterteil' : 'Kleid'}
            </button>
          ))}
        </div>
      )}
      {missing ? (
        <EmptyState
          title={`Noch keine ${missing.plural}`}
          text="Fotografiere ein paar Teile, dann kannst du hier selbst kombinieren."
          action={{ label: 'Zum Schrank', to: '/schrank' }}
        />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {rows.map((r) => (
              <Carousel
                key={`${mode}-${r.slot}`}
                label={r.label}
                items={lists[r.slot]}
                index={Math.min(index[r.slot], lists[r.slot].length - 1)}
                onIndex={(i) => setIndex((old) => ({ ...old, [r.slot]: i }))}
                locked={!!locked[r.slot]}
                onLock={() => setLocked((l) => ({ ...l, [r.slot]: !l[r.slot] }))}
                // a bit smaller when the "Darüber" and "Gürtel" rows need room too
                className={HEIGHTS[r.slot === 'shoes' ? 'shoes' : mode][extraRows]}
              />
            ))}
            {layers.length > 0 && (
              <LayerRow items={layers} value={layerId} onChange={setLayer} locked={layerLocked} onLock={() => setLayerLocked((l) => !l)} />
            )}
            {belts.length > 0 && (
              <LayerRow label="Gürtel" items={belts} value={beltId} onChange={setBelt} locked={beltLocked} onLock={() => setBeltLocked((l) => !l)} />
            )}
          </div>
          <div className="mx-4 mt-4 flex gap-2">
            <button type="button" onClick={() => void onMix()} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent font-medium text-on-accent shadow-soft active:scale-[0.98]">
              <MaterialIcon name="shuffle" className="size-5" /> Mischen
            </button>
            <button type="button" onClick={onSave} aria-label="Im Lookbook speichern" className="grid min-h-12 min-w-12 place-items-center rounded-full bg-surface shadow-soft active:scale-95">
              <MaterialIcon name="star" />
            </button>
            <PlanDayButton
              onPick={(d) => void plansRepo(db).add(pieces(), d, 'combine', clock()).then(() => say(`Geplant für ${dayLabel(d)}`))}
              className="grid min-h-12 min-w-12 place-items-center rounded-full bg-surface shadow-soft active:scale-95"
            >
              <MaterialIcon name="calendar_month" />
            </PlanDayButton>
            <button
              type="button"
              onClick={() => void navigate(tryOnLink(pieces(), 'manual'))}
              aria-label="Anprobieren"
              className="grid min-h-12 min-w-12 place-items-center rounded-full bg-surface shadow-soft active:scale-95"
            >
              <MaterialIcon name="apparel" />
            </button>
            <button type="button" onClick={onWear} className="min-h-12 rounded-full bg-surface px-4 text-sm font-medium shadow-soft active:scale-95">
              Heute getragen
            </button>
          </div>
          {[...rows.map((r) => selected(r.slot)?.id), layerId, beltId].some((id) => id && reserved.has(id)) && (
            <p className="mx-4 mt-2 text-center text-sm">Ein Teil hier ist für deine Reise eingeplant. Beim Mischen lasse ich Reiseteile weg.</p>
          )}
          <p className="mx-4 mt-2 text-center text-xs text-muted">Wisch die Reihen zur Seite. Das Schloss hält eine Reihe beim Mischen fest.</p>
        </>
      )}
      <Toast text={toast} />
    </Page>
  )
}
