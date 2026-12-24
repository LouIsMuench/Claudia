import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { db } from '../../db/db'
import { reservedItemIds } from '../../engine/reserve'
import { HISTORY } from '../../engine/weights'
import { localDay } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import { queue } from '../../pipeline/appQueue'
import { Cutout } from '../../ui/Cutout'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { useSetting } from '../settings/useSetting'
import { AddPhotos } from './AddPhotos'
import { CatalogFilters } from './CatalogFilters'
import { filterItems, type CatalogFilter } from './filter'
import { JobProgress } from './JobProgress'
import { tripState } from '../trips/tripState'
import { MaterialIcon } from '../../ui/MaterialIcon'


function parseFilter(raw: string | null): CatalogFilter {
  try {
    return raw ? (JSON.parse(raw) as CatalogFilter) : {}
  } catch {
    return {}
  }
}

export function WardrobePage() {
  const items = useLiveQuery(() => db.items.orderBy('createdAt').reverse().toArray())
  const jobCount = useLiveQuery(() => db.jobs.count())
  const notWornDays = useSetting<number>('notWornDays') ?? HISTORY.longUnwornDays
  // filter lives in the URL, so it survives opening an item and coming back
  const [params, setParams] = useSearchParams()
  const filter = parseFilter(params.get('f'))
  const setFilter = (f: CatalogFilter) => setParams(Object.keys(f).length ? { f: JSON.stringify(f) } : {}, { replace: true })
  const [now] = useState(() => Date.now())

  const shown = items ? filterItems(items, filter, now, notWornDays) : []
  const reserved = useLiveQuery(async () => {
    const { trips, plans } = await tripState(db)
    return reservedItemIds(trips, plans, localDay(now))
  }, [now])

  return (
    <Page title="Schrank">
      <AddPhotos />
      <JobProgress onRetry={(id) => void queue.retry(id)} />
      {items?.every((i) => i.status !== 'active') && !filter.archived && !jobCount && (
        <EmptyState
          title="Dein Schrank ist noch leer"
          text="Fotografiere dein erstes Teil – flach auf dem Boden oder am Bügel. Du kannst auch mehrere Fotos aus der Galerie wählen. Den Rest erledige ich."
        />
      )}
      {!!items?.length && (
        <>
          <CatalogFilters items={items} value={filter} onChange={setFilter} />
          {shown.length === 0 ? (
            <div className="px-6 pt-10 pb-28 text-center text-muted">
              <p>Dazu finde ich nichts in deinem Schrank.</p>
              <button type="button" onClick={() => setFilter({})} className="mt-2 min-h-11 text-accent underline">
                Alle Teile zeigen
              </button>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] min-[480px]:grid-cols-3">
              {shown.map((item) => (
                <li key={item.id}>
                  <Link to={`/schrank/${item.id}`} className="relative block active:scale-[0.98]">
                    <Cutout imageId={item.thumbnailId} alt={CATEGORY_LABELS[item.category]} className="aspect-square" />
                    {reserved?.has(item.id) && (
                      <span className="absolute top-2 left-2.5 text-accent" aria-label="Für die Reise eingeplant">
                        <MaterialIcon name="calendar_month" className="size-5" />
                      </span>
                    )}
                    {item.favorite && (
                      <span className="absolute top-2 right-2.5 text-accent" aria-label="Lieblingsteil">
                        <MaterialIcon name="favorite_filled" className="size-5" />
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  )
}
