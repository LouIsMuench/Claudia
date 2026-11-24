import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import { outfitsRepo, settingsRepo, wearRepo } from '../../db/repositories'
import { localDay } from '../../lib/format'
import type { Id, Item, Outfit } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { EmptyState } from '../../ui/EmptyState'
import { OutfitCard } from '../../ui/OutfitCard'
import { Page } from '../../ui/Page'
import { Toast } from '../../ui/Toast'

const clock = () => Date.now()
const SLOTS = ['top', 'bottom', 'onepiece', 'shoes'] as const

/** Pieces of a stored outfit; items deleted since then are counted, not shown. */
function resolve(o: Outfit, byId: Map<Id, Item>) {
  const ids = SLOTS.flatMap((s) => (o.items[s] ? [[s, o.items[s]] as const] : []))
  const pieces = Object.fromEntries(ids.flatMap(([s, id]) => (byId.has(id) ? [[s, byId.get(id)!]] : [])))
  return { pieces, ids: ids.map(([, id]) => id).filter((id) => byId.has(id)), missing: ids.filter(([, id]) => !byId.has(id)).length }
}

export function LookbookPage() {
  const outfits = useLiveQuery(() => db.outfits.orderBy('createdAt').reverse().filter((o) => o.saved).toArray())
  const items = useLiveQuery(() => db.items.toArray())
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const [occasion, setOccasion] = useState<Id>()
  const [toast, setToast] = useState<string>()

  if (!outfits || !items) return null
  const byId = new Map(items.map((i) => [i.id, i]))
  const shown = outfits.filter((o) => !occasion || o.occasion === occasion)
  const used = new Set(outfits.map((o) => o.occasion))

  const say = (text: string) => {
    setToast(text)
    setTimeout(() => setToast(undefined), 2200)
  }
  const onWear = (ids: Id[]) => {
    const now = clock()
    void wearRepo(db).log(ids, localDay(now), now).then(() => say('Viel Spaß heute! Ist eingetragen ✓'))
  }

  if (!outfits.length) {
    return (
      <Page title="Lookbook" back="/mehr">
        <EmptyState
          title="Noch keine Lieblings-Outfits"
          text="Wenn dir ein Vorschlag gefällt, speichere ihn mit ☆ – er landet dann hier."
          action={{ label: 'Zu den Vorschlägen', to: '/' }}
        />
      </Page>
    )
  }

  return (
    <Page title="Lookbook" back="/mehr">
      <div className="mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Chip selected={!occasion} onClick={() => setOccasion(undefined)}>
          Alle
        </Chip>
        {occasions
          ?.filter((o) => used.has(o.id))
          .map((o) => (
            <Chip key={o.id} selected={occasion === o.id} onClick={() => setOccasion(occasion === o.id ? undefined : o.id)}>
              {o.label}
            </Chip>
          ))}
      </div>
      {shown.length === 0 && <p className="px-6 py-8 text-center text-muted">Für diesen Anlass hast du noch nichts gespeichert.</p>}
      <ul className="grid grid-cols-2 gap-3 px-4">
        {shown.map((o) => {
          const { pieces, ids, missing } = resolve(o, byId)
          return (
            <li key={o.id} className="flex flex-col gap-1">
              <OutfitCard pieces={pieces} missing={missing} className="aspect-[3/4]" />
              <div className="flex">
                <button type="button" disabled={!ids.length} onClick={() => onWear(ids)} className="min-h-11 flex-1 rounded-full text-sm font-medium active:bg-surface-2 disabled:opacity-40">
                  Heute an
                </button>
                <button
                  type="button"
                  aria-label="Aus dem Lookbook entfernen"
                  onClick={() => void outfitsRepo(db).unsave(o.id)}
                  className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2"
                >
                  ✕
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <Toast text={toast} />
    </Page>
  )
}
