import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { outfitItemIds } from '../../engine/reserve'
import { daysFromTo, localDay } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import type { Trip } from '../../types/domain'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { Cutout } from '../../ui/Cutout'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { dueReminders } from './reminders'

const clock = () => Date.now()
/** shoes and jackets do not go in the washing machine */
const WASHABLE = new Set(['top', 'bottom', 'onepiece', 'layer'])
const card = 'mx-4 mb-3 flex shrink-0 flex-col gap-2 rounded-card bg-surface p-3 shadow-soft'

const finish = (trip: Trip, kind: 'wash' | 'pack') => void db.trips.update(trip.id, { doneReminders: [...trip.doneReminders, kind] })

function Close({ trip, kind }: { trip: Trip; kind: 'wash' | 'pack' }) {
  return (
    <button type="button" onClick={() => finish(trip, kind)} aria-label="Ausblenden" className="grid size-11 shrink-0 place-items-center rounded-full active:bg-surface-2">
      <MaterialIcon name="close" className="size-5" />
    </button>
  )
}

/** Phase 7.11: "In einer Woche geht's nach X – diese Teile noch waschen" and "Morgen geht's los – Packliste". */
export function TripReminderCards() {
  const due = useLiveQuery(async () => {
    const today = localDay(clock())
    const trips = await db.trips.where('end').aboveOrEqual(today).toArray()
    return Promise.all(
      dueReminders(trips, today).map(async (r) => {
        const trip = trips.find((t) => t.id === r.tripId)!
        const plans = await db.plans.where('tripId').equals(trip.id).toArray()
        const items = (await db.items.bulkGet([...new Set(plans.flatMap((p) => outfitItemIds(p.items)))])).filter((i) => !!i && WASHABLE.has(i.slot))
        return { ...r, trip, items: items.map((i) => i!), daysLeft: daysFromTo(today, trip.start, 30).length - 1 }
      }),
    )
  })

  return due?.map(({ trip, kind, items, daysLeft }) =>
    kind === 'pack' ? (
      <section key={trip.id + kind} className={`${card} flex-row items-center`}>
        <ClaudiaAvatar className="size-9 shrink-0" />
        <p className="flex-1 text-sm">Morgen geht&apos;s los nach {trip.place.name}!</p>
        <Link to={`/kalender/reise/${trip.id}/packliste`} className="min-h-11 content-center rounded-full bg-accent px-4 text-sm font-medium text-on-accent">
          Packliste
        </Link>
        <Close trip={trip} kind="pack" />
      </section>
    ) : (
      <section key={trip.id + kind} className={card}>
        <div className="flex items-center gap-2">
          <ClaudiaAvatar className="size-9 shrink-0" />
          <p className="flex-1 text-sm">{daysLeft === 7 ? 'In einer Woche' : `In ${daysLeft} Tagen`} geht&apos;s nach {trip.place.name} – diese Teile noch waschen:</p>
          <Close trip={trip} kind="wash" />
        </div>
        <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {items.map((i) => {
            const clean = trip.washedItemIds.includes(i.id)
            return (
              <li key={i.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={clean}
                  onClick={() => {
                    const washed = clean ? trip.washedItemIds.filter((x) => x !== i.id) : [...trip.washedItemIds, i.id]
                    // everything clean: the card is done
                    const allClean = items.every((x) => washed.includes(x.id))
                    void db.trips.update(trip.id, { washedItemIds: washed, ...(allClean ? { doneReminders: [...trip.doneReminders, 'wash' as const] } : {}) })
                  }}
                  className="flex w-16 flex-col items-center gap-1 text-xs"
                >
                  <span className="relative">
                    <Cutout imageId={i.thumbnailId} alt={CATEGORY_LABELS[i.category]} className={`size-14 ${clean ? 'opacity-50' : ''}`} />
                    {clean && <MaterialIcon name="check" className="absolute inset-0 m-auto size-7 text-accent" />}
                  </span>
                  {clean ? 'sauber' : 'ist sauber?'}
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    ),
  )
}
