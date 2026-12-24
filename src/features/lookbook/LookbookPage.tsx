import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { outfitsRepo, plansRepo, settingsRepo, wearRepo } from '../../db/repositories'
import { dayLabel, localDay } from '../../lib/format'
import type { Id } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { EmptyState } from '../../ui/EmptyState'
import { OutfitCard } from '../../ui/OutfitCard'
import { PlanDayButton } from '../../ui/PlanDayButton'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { Page } from '../../ui/Page'
import { Toast } from '../../ui/Toast'
import { useToast } from '../../ui/useToast'
import { useImageUrl } from '../../ui/useImageUrl'
import { tryOnLink } from '../tryon/tryOn'
import { MaterialIcon } from '../../ui/MaterialIcon'

const clock = () => Date.now()

function TryOnImage({ id }: { id: string }) {
  const url = useImageUrl(id)
  return <div className="aspect-[3/4] overflow-hidden rounded-card bg-surface-2">{url && <img src={url} alt="Anprobe" className="size-full object-cover object-top" />}</div>
}

export function LookbookPage() {
  const outfits = useLiveQuery(() => db.outfits.orderBy('createdAt').reverse().filter((o) => o.saved).toArray())
  const items = useLiveQuery(() => db.items.toArray())
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const [occasion, setOccasion] = useState<Id>()
  const { toast, say } = useToast()

  if (!outfits || !items) return null
  const byId = new Map(items.map((i) => [i.id, i]))
  const shown = outfits.filter((o) => !occasion || o.occasion === occasion)
  const used = new Set(outfits.map((o) => o.occasion))

  const onWear = (ids: Id[], occasion?: Id) => {
    const now = clock()
    void wearRepo(db)
      .wearOutfit(ids, localDay(now), now, { occasion })
      .then((logId) => say(logId ? 'Viel Spaß heute! Ist eingetragen.' : 'Die Teile stehen heute schon in deinem Tagebuch.'))
  }

  if (!outfits.length) {
    return (
      <Page title="Lookbook" back="/mehr">
        <EmptyState
          title="Noch keine Lieblings-Outfits"
          text="Wenn dir ein Vorschlag gefällt, speichere ihn mit dem Stern – er landet dann hier."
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
          const { pieces, ids, missing } = resolveOutfit(o.items, byId)
          return (
            <li key={o.id} className="flex flex-col gap-1">
              {o.tryOnImageId ? (
                <Link to={tryOnLink(o.items, o.source)} aria-label="Anprobe ansehen">
                  <TryOnImage id={o.tryOnImageId} />
                </Link>
              ) : (
                <OutfitCard pieces={pieces} missing={missing} className="aspect-[3/4]" />
              )}
              <div className="flex">
                <button type="button" disabled={!ids.length} onClick={() => onWear(ids, o.occasion)} className="min-h-11 flex-1 rounded-full text-sm font-medium active:bg-surface-2 disabled:opacity-40">
                  Heute an
                </button>
                {!missing && (
                  <PlanDayButton
                    onPick={(d) => void plansRepo(db).add(o.items, d, 'lookbook', clock(), o.occasion).then(() => say(`Geplant für ${dayLabel(d)}`))}
                    className="grid size-11 place-items-center rounded-full active:bg-surface-2"
                  >
                    <MaterialIcon name="calendar_month" />
                  </PlanDayButton>
                )}
                {!o.tryOnImageId && !missing && (
                  <Link to={tryOnLink(o.items, o.source)} aria-label="Anprobieren" className="grid size-11 place-items-center rounded-full active:bg-surface-2">
                    <MaterialIcon name="apparel" />
                  </Link>
                )}
                <button
                  type="button"
                  aria-label="Aus dem Lookbook entfernen"
                  onClick={() => void outfitsRepo(db).unsave(o.id)}
                  className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2"
                >
                  <MaterialIcon name="close" />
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
