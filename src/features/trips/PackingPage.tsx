import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { CATEGORY_LABELS, SLOT_LABELS } from '../../lib/labels'
import type { Trip } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { Page } from '../../ui/Page'
import { Toast } from '../../ui/Toast'
import { packingList } from './packing'

const MAX_POINT = 80
const row = 'flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left active:bg-surface-2'

function Check({ done }: { done: boolean }) {
  return (
    <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${done ? 'border-accent bg-accent text-on-accent' : 'border-border'}`}>
      {done && <MaterialIcon name="check" className="size-4" />}
    </span>
  )
}

/** Packing list of a trip (Phase 7.9): planned pieces plus jacket, her own points, everything can be ticked off. */
export function PackingPage() {
  const { id = '' } = useParams()
  const trip = useLiveQuery(() => db.trips.get(id), [id])
  const data = useLiveQuery(async () => {
    const [plans, items] = await Promise.all([db.plans.where('tripId').equals(id).toArray(), db.items.toArray()])
    return { plans, items }
  }, [id])
  const [text, setText] = useState('')
  const [toast, setToast] = useState<string>()

  if (!trip || !data) return <Page title="Packliste" back="/kalender">{null}</Page>

  const { groups, ids } = packingList(
    data.plans.map((p) => p.items),
    data.items,
    trip.weather,
  )
  const set = (changes: Partial<Trip>) => void db.trips.update(id, changes)
  const packed = new Set(trip.packedItemIds)
  const done = ids.filter((i) => packed.has(i)).length + trip.packItems.filter((p) => p.done).length
  const total = ids.length + trip.packItems.length

  const add = (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim().slice(0, MAX_POINT)
    if (!t) return
    set({ packItems: [...trip.packItems, { text: t, done: false }] })
    setText('')
  }
  const remember = () => {
    void settingsRepo(db)
      .set('packTemplate', trip.packItems.map((p) => p.text))
      .then(() => {
        setToast('Gemerkt – deine nächste Reise startet damit.')
        setTimeout(() => setToast(undefined), 2200)
      })
  }

  return (
    <Page title="Packliste" back={`/kalender/reise/${id}`}>
      <div className="flex flex-col gap-5 px-4 pb-8">
        <div className="flex flex-col gap-2">
          <p className="text-muted">
            {trip.name} · {done} von {total} eingepackt
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
        </div>

        {groups.map((g) => (
          <section key={g.slot} className="flex flex-col gap-1">
            <h2 className="font-semibold">{SLOT_LABELS[g.slot]}</h2>
            {g.items.map((i) => (
              <button
                key={i.id}
                type="button"
                aria-pressed={packed.has(i.id)}
                onClick={() => set({ packedItemIds: packed.has(i.id) ? trip.packedItemIds.filter((x) => x !== i.id) : [...trip.packedItemIds, i.id] })}
                className={row}
              >
                <Check done={packed.has(i.id)} />
                <Cutout imageId={i.thumbnailId} alt="" className="size-12 shrink-0" />
                <span className={packed.has(i.id) ? 'text-muted line-through' : ''}>
                  {CATEGORY_LABELS[i.category]}
                  {i.colors[0] && <span className="text-muted">, {i.colors[0].name}</span>}
                </span>
              </button>
            ))}
          </section>
        ))}

        <section className="flex flex-col gap-1">
          <h2 className="font-semibold">Sonst noch</h2>
          {trip.packItems.map((p, n) => (
            <div key={n} className="flex items-center">
              <button
                type="button"
                aria-pressed={p.done}
                onClick={() => set({ packItems: trip.packItems.map((x, m) => (m === n ? { ...x, done: !x.done } : x)) })}
                className={`${row} flex-1`}
              >
                <Check done={p.done} />
                <span className={p.done ? 'text-muted line-through' : ''}>{p.text}</span>
              </button>
              <button
                type="button"
                aria-label={`${p.text} entfernen`}
                onClick={() => set({ packItems: trip.packItems.filter((_, m) => m !== n) })}
                className="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-surface-2"
              >
                <MaterialIcon name="close" className="size-5" />
              </button>
            </div>
          ))}
          <form onSubmit={add} className="mt-1 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_POINT}
              placeholder="z. B. Ladekabel, Kulturbeutel"
              aria-label="Eigener Punkt"
              className="min-h-12 min-w-0 flex-1 rounded-full border border-border bg-surface px-4"
            />
            <button type="submit" className="min-h-12 rounded-full bg-surface px-4 font-medium shadow-soft active:scale-95">
              Dazu
            </button>
          </form>
          {trip.packItems.length > 0 && (
            <button type="button" onClick={remember} className="mt-2 min-h-11 self-start rounded-full px-2 text-sm font-medium text-accent">
              Für nächste Reisen merken
            </button>
          )}
        </section>
      </div>
      <Toast text={toast} />
    </Page>
  )
}
