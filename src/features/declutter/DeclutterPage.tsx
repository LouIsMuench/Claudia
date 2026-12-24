import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { itemsRepo, settingsRepo } from '../../db/repositories'
import { outfitsWith } from '../../engine/recommend'
import { formatDate, formatNumber } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import type { Id, Item } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'
import { EmptyState } from '../../ui/EmptyState'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { Page } from '../../ui/Page'
import { focusRow } from '../combine/focus'
import { useSetting } from '../settings/useSetting'
import { engineSettings } from '../profile/profile'
import { declutterCandidates, sanitizeKept, withKept } from './declutter'

const clock = () => Date.now()
const btn = 'min-h-14 flex-1 rounded-full px-5 font-medium active:scale-[0.98]'

/** How many good outfits the piece still makes, counted like in the shop-check: no weather, no occasion. */
function useOutfitCount(item: Item | undefined): number | undefined {
  const [count, setCount] = useState<{ id: Id; n: number }>()
  useEffect(() => {
    // only ever for the top card: this scores the whole wardrobe once
    // shortcut: fine up to ~70 pieces (100 pieces took 0.8 s on a PC); above that, move it into a worker
    if (!item || !focusRow(item)) return
    let cancelled = false
    void (async () => {
      const all = await db.items.where('status').equals('active').toArray()
      const ctx = { now: clock(), ...(await engineSettings(db)) }
      const n = outfitsWith(all.filter((i) => i.id !== item.id), item, ctx).length
      if (!cancelled) setCount({ id: item.id, n })
    })()
    return () => {
      cancelled = true
    }
  }, [item])
  return item && count?.id === item.id ? count.n : undefined
}

function Facts({ item }: { item: Item }) {
  const perWear = item.price && item.wearCount > 0 ? item.price / item.wearCount : undefined
  return (
    <p className="mt-1 text-sm text-muted">
      {item.wearCount === 0 ? 'Noch nie getragen' : `${item.wearCount}× getragen, zuletzt am ${formatDate(item.lastWornAt ?? item.updatedAt)}`}
      {perWear !== undefined && ` · ${formatNumber(perWear)} € pro Tragen`}
    </p>
  )
}

/** SPEC 9: pieces she has not worn for a long time, one at a time, with what each still makes possible. */
export function DeclutterPage() {
  const items = useLiveQuery(() => db.items.toArray())
  // useSetting, not a plain get: a missing row is null there, and undefined only while it loads
  const keptRaw = useSetting<unknown>('declutterKept')
  const days = useLiveQuery(() => engineSettings(db).then((e) => e.longUnwornDays))
  const [undo, setUndo] = useState<{ id: Id; text: string }>()

  if (!items || keptRaw === undefined || days === undefined) return null
  const kept = sanitizeKept(keptRaw)
  const pile = declutterCandidates(items, kept, clock(), days)
  const [top] = pile

  const decide = (item: Item, keep: boolean) => {
    const now = clock()
    if (keep) void settingsRepo(db).set('declutterKept', withKept(kept, item.id, now))
    else void itemsRepo(db).update(item.id, { status: 'sortOut' }, now)
    setUndo({ id: item.id, text: `${CATEGORY_LABELS[item.category]} ${keep ? 'behältst du' : 'ist aussortiert'}.` })
  }
  const undoLast = () => {
    if (!undo) return
    void settingsRepo(db).set('declutterKept', Object.fromEntries(Object.entries(kept).filter(([id]) => id !== undo.id)))
    void itemsRepo(db).update(undo.id, { status: 'active' }, clock())
    setUndo(undefined)
  }

  return (
    <Page title="Ausmisten" back="/mehr">
      {!top ? (
        <EmptyState
          title="Nichts zum Ausmisten"
          text={`Alles, was du besitzt, hast du in den letzten ${days} Tagen getragen oder schon einmal entschieden. Schau später wieder vorbei.`}
          action={{ label: 'Zum Schrank', to: '/schrank' }}
        />
      ) : (
        <Card key={top.id} item={top} left={pile.length} onDecide={decide} />
      )}
      {undo && (
        <div className="mx-4 mt-4 flex items-center gap-2 rounded-card bg-surface p-3 text-sm shadow-soft">
          <span className="flex-1">{undo.text}</span>
          <button type="button" onClick={undoLast} className="min-h-11 rounded-full px-4 font-medium text-accent underline">
            Rückgängig
          </button>
        </div>
      )}
      <p className="mx-4 mt-6 text-sm text-muted">
        Aussortierte Teile bleiben im Schrank unter „Aussortiert“, bis du sie archivierst oder löschst.{' '}
        <Link to={`/schrank?f=${encodeURIComponent(JSON.stringify({ status: 'sortOut' }))}`} className="text-accent underline">
          Ansehen
        </Link>
      </p>
    </Page>
  )
}

function Card({ item, left, onDecide }: { item: Item; left: number; onDecide: (item: Item, keep: boolean) => void }) {
  const outfits = useOutfitCount(item)
  return (
    <div className="px-4">
      <p className="mb-2 text-sm text-muted">Noch {left} {left === 1 ? 'Teil' : 'Teile'}</p>
      <div className="rounded-card bg-surface p-4 shadow-soft">
        <Link to={`/schrank/${item.id}`}>
          <Cutout imageId={item.photoCutoutId} alt={CATEGORY_LABELS[item.category]} className="aspect-square w-full" />
        </Link>
        <h2 className="mt-3 font-medium">{CATEGORY_LABELS[item.category]}</h2>
        <Facts item={item} />
        {outfits !== undefined && (
          <p className="mt-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
            <MaterialIcon name="shuffle" className="size-5 shrink-0 text-muted" />
            {outfits === 0 ? 'Dazu passt gerade nichts aus deinem Schrank.' : `Macht ${outfits} ${outfits === 1 ? 'gutes Outfit' : 'gute Outfits'} möglich.`}
          </p>
        )}
      </div>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => onDecide(item, false)} className={`${btn} border border-border bg-surface`}>
          Aussortieren
        </button>
        <button type="button" onClick={() => onDecide(item, true)} className={`${btn} bg-accent text-on-accent shadow-soft`}>
          Behalten
        </button>
      </div>
    </div>
  )
}
