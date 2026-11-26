import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import { formatDate } from '../../lib/format'
import { EmptyState } from '../../ui/EmptyState'
import { OutfitCard } from '../../ui/OutfitCard'
import { Page } from '../../ui/Page'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { Toast } from '../../ui/Toast'
import { toOutfit } from '../chat/claudia'
import { dislikedLooks, forgetDislike, turnIntoLike, type DislikedLook } from './disliked'

/** "Abgelehnte Looks": everything she swiped away, with a way to take the "no" back. */
export function DislikedPage() {
  const feedback = useLiveQuery(() => db.feedback.toArray())
  const items = useLiveQuery(() => db.items.toArray())
  const [toast, setToast] = useState<string>()

  if (!feedback || !items) return null
  // archived pieces still show here (it is her history); deleted ones are counted
  const catalog = new Map(items.map((i) => [i.id, { ...i, status: 'active' as const }]))
  const byId = new Map(items.map((i) => [i.id, i]))
  const looks = dislikedLooks(feedback)

  const say = (text: string) => {
    setToast(text)
    setTimeout(() => setToast(undefined), 2200)
  }
  const act = (look: DislikedLook, like: boolean) =>
    void (like ? turnIntoLike(db, look) : forgetDislike(db, look)).then(() =>
      say(like ? 'Okay, merk ich mir als „gefällt mir“.' : 'Okay, ich schlag es wieder ganz normal vor.'),
    )

  return (
    <Page title="Abgelehnte Looks" back="/mehr">
      {!looks.length ? (
        <EmptyState title="Nichts abgelehnt" text="Wenn du auf „Heute“ ein Outfit nach links wischst, landet es hier. Hier kannst du es dir anders überlegen." />
      ) : (
        <>
          <p className="mx-6 mb-3 text-sm text-muted">Diese Outfits hast du weggewischt. Claudia schlägt sie und ähnliche Kombis deshalb seltener vor.</p>
          <ul className="grid grid-cols-2 gap-3 px-4 pb-4">
            {looks.map((look) => {
              const outfit = toOutfit(look.itemIds, catalog) ?? {}
              const { pieces } = resolveOutfit(outfit, byId)
              return (
                <li key={look.key} className="flex flex-col gap-1">
                  <OutfitCard pieces={pieces} missing={look.itemIds.filter((id) => !byId.has(id)).length} className="aspect-[3/4]" />
                  <p className="text-center text-xs text-muted">abgelehnt am {formatDate(look.lastAt)}</p>
                  <button type="button" onClick={() => act(look, true)} className="min-h-11 rounded-full bg-accent text-sm font-medium text-on-accent active:scale-[0.98]">
                    Gefällt mir doch
                  </button>
                  <button type="button" onClick={() => act(look, false)} className="min-h-11 rounded-full border border-border text-sm font-medium active:scale-[0.98]">
                    Doch okay
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      <Toast text={toast} />
    </Page>
  )
}
