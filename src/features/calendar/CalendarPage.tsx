import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { plansRepo, settingsRepo } from '../../db/repositories'
import { dayLabel, localDay } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import type { Id, Item, Plan, WearLog } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'
import { Icon } from '../../ui/Icon'
import { OutfitCard } from '../../ui/OutfitCard'
import { Page } from '../../ui/Page'
import { PlanDayButton } from '../../ui/PlanDayButton'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { monthGrid } from './month'

const clock = () => Date.now()
const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const small = 'min-h-11 flex-1 rounded-full text-sm font-medium active:bg-surface-2'

/** Calendar (Phase 7.4): what she wore (with memories) and what is planned. */
export function CalendarPage() {
  const today = localDay(clock())
  const [month, setMonth] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }))
  const [day, setDay] = useState(today)
  const grid = monthGrid(month.y, month.m)
  const first = grid.find(Boolean)!
  const last = grid.at(-1)!
  const worn = useLiveQuery(async () => new Set((await db.wearLogs.where('date').between(first, last, true, true).toArray()).map((l) => l.date)), [first])
  const planned = useLiveQuery(async () => new Set((await plansRepo(db).between(first, last)).map((p) => p.date)), [first])
  const logs = useLiveQuery(() => db.wearLogs.where('date').equals(day).toArray(), [day])
  const plans = useLiveQuery(() => db.plans.where('date').equals(day).toArray(), [day])
  const items = useLiveQuery(() => db.items.toArray())
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())

  const shift = (delta: number) => setMonth(({ y, m }) => ({ y: m + delta < 0 ? y - 1 : m + delta > 11 ? y + 1 : y, m: (m + delta + 12) % 12 }))
  const byId = new Map(items?.map((i) => [i.id, i]))
  const title = new Date(month.y, month.m, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })

  return (
    <Page title="Kalender" back="/mehr">
      <div className="flex flex-col gap-4 px-4 pb-8">
        <section className="rounded-card bg-surface p-2 shadow-soft">
          <div className="flex items-center">
            <button type="button" aria-label="Vorheriger Monat" onClick={() => shift(-1)} className="grid size-11 place-items-center rounded-full active:bg-surface-2">
              <Icon name="back" />
            </button>
            <h2 className="flex-1 text-center font-semibold">{title}</h2>
            <button type="button" aria-label="Nächster Monat" onClick={() => shift(1)} className="grid size-11 place-items-center rounded-full active:bg-surface-2">
              <Icon name="chevron" />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-muted">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1">
                {w}
              </span>
            ))}
            {grid.map((d, i) =>
              d ? (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(d)}
                  aria-pressed={d === day}
                  className={`flex min-h-11 flex-col items-center justify-center rounded-xl text-sm text-text ${d === day ? 'bg-accent-soft font-semibold' : ''} ${d === today ? 'ring-1 ring-accent' : ''}`}
                >
                  {Number(d.slice(8))}
                  <span className="flex h-1.5 gap-0.5">
                    {worn?.has(d) && <span className="size-1.5 rounded-full bg-accent" aria-label="getragen" />}
                    {planned?.has(d) && <span className="size-1.5 rounded-full border border-accent" aria-label="geplant" />}
                  </span>
                </button>
              ) : (
                <span key={`pad-${i}`} />
              ),
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">{dayLabel(day)}</h2>
          {logs?.map((l) => (
            <WornDay key={l.id} log={l} byId={byId} />
          ))}
          {plans?.map((p) => (
            <PlannedOutfit key={p.id} plan={p} byId={byId} occasion={occasions?.find((o) => o.id === p.occasion)?.label} />
          ))}
          {logs?.length === 0 && plans?.length === 0 && (
            <p className="text-sm text-muted">
              {day < today
                ? 'An diesem Tag ist nichts eingetragen.'
                : 'Noch nichts geplant. Planen kannst du im Lookbook, beim Kombinieren und bei einem Vorschlag auf „Heute“ (Kalender-Knopf).'}
            </p>
          )}
        </section>
      </div>
    </Page>
  )
}

function WornDay({ log, byId }: { log: WearLog; byId: ReadonlyMap<Id, Item> }) {
  const pieces = log.itemIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
  const photos = log.photoIds?.length ?? 0
  return (
    <Link to={`/kalender/erinnerung/${log.id}`} className="flex flex-col gap-2 rounded-card bg-surface p-3 shadow-soft active:bg-surface-2">
      <span className="text-xs text-muted">Getragen</span>
      <span className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {pieces.map((i) => (
          <Cutout key={i.id} imageId={i.thumbnailId} alt={CATEGORY_LABELS[i.category]} className="size-14 shrink-0" />
        ))}
        {log.photoIds?.[0] && <Cutout imageId={log.photoIds[0]} alt="Erinnerungsfoto" className="size-14 shrink-0" />}
      </span>
      <span className="text-sm">
        {log.note ?? (photos ? '' : 'Foto oder Notiz dazu?')}
        {photos > 0 && <span className="text-muted"> {photos === 1 ? '· 1 Foto' : `· ${photos} Fotos`}</span>}
      </span>
    </Link>
  )
}

function PlannedOutfit({ plan, byId, occasion }: { plan: Plan; byId: ReadonlyMap<Id, Item>; occasion?: string }) {
  const [confirm, setConfirm] = useState(false)
  const { pieces, missing } = resolveOutfit(plan.items, byId)
  return (
    <div className="flex gap-3 rounded-card bg-surface p-3 shadow-soft">
      <OutfitCard pieces={pieces} missing={missing} className="aspect-[3/4] w-28 shrink-0" />
      <div className="flex flex-1 flex-col gap-1">
        <span className="text-xs text-muted">Geplant{occasion ? ` · ${occasion}` : ''}</span>
        <div className="mt-auto flex flex-col">
          <PlanDayButton label="Auf einen anderen Tag verschieben" onPick={(d) => void plansRepo(db).move(plan.id, d)} className={small}>
            Verschieben
          </PlanDayButton>
          <button type="button" onClick={() => (confirm ? void plansRepo(db).remove(plan.id) : setConfirm(true))} className={`${small} text-muted`}>
            {confirm ? 'Wirklich löschen? Nochmal tippen' : 'Löschen'}
          </button>
        </div>
      </div>
    </div>
  )
}
