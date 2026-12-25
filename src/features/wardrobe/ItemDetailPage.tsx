import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { db } from '../../db/db'
import { imagesRepo, itemsRepo, wearRepo } from '../../db/repositories'
import { formatDate, localDay } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import { Cutout } from '../../ui/Cutout'
import { FOCUS_PARAM, focusRow } from '../combine/focus'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { prepareCutout } from '../../pipeline/appQueue'
import { ModelDownloadHint } from '../../ui/ModelDownloadHint'
import { CutoutEraser } from './CutoutEraser'
import { TagEditor } from './TagEditor'
import { MaterialIcon } from '../../ui/MaterialIcon'

const btn = 'min-h-12 rounded-full border border-border px-5 font-medium active:scale-[0.98] disabled:opacity-50'

export function ItemDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [today] = useState(() => localDay(Date.now()))
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [erasing, setErasing] = useState(false)
  const [redo, setRedo] = useState<{ asked: boolean; busy: boolean; error?: string }>({ asked: false, busy: false })
  const item = useLiveQuery(() => db.items.get(id), [id])
  const wornToday = useLiveQuery(() => db.wearLogs.where('date').equals(today).filter((l) => l.itemIds.includes(id)).count(), [id, today])
  const outfitCount = useLiveQuery(
    () => db.outfits.filter((o) => Object.values(o.items).flat().includes(id)).count(),
    [id],
  )

  if (item === undefined && wornToday === undefined) return null
  if (!item)
    return (
      <Page title="Nicht gefunden" back="/schrank">
        <EmptyState title="Dieses Teil gibt es nicht mehr" text="Vielleicht hast du es gelöscht." action={{ label: 'Zum Schrank', to: '/schrank' }} />
      </Page>
    )

  const repo = itemsRepo(db)
  const update = (changes: Parameters<typeof repo.update>[1]) => void repo.update(item.id, changes, Date.now())
  const inWardrobe = item.status === 'active'
  const sortedOut = item.status === 'sortOut'

  return (
    <Page title={CATEGORY_LABELS[item.category]} back="/schrank">
      <div className="space-y-6 px-4 pb-8">
        {erasing ? (
          <CutoutEraser
            imageId={item.photoCutoutId}
            originalId={item.photoOriginalId}
            onCancel={() => setErasing(false)}
            onDone={async (cutout, thumbnail) => {
              await repo.replaceCutout(item.id, cutout, thumbnail, Date.now())
              setErasing(false)
            }}
          />
        ) : (
          <div>
            <div className="relative">
              <Cutout imageId={item.photoCutoutId} alt={CATEGORY_LABELS[item.category]} className="aspect-square w-full" />
              <button
                type="button"
                aria-pressed={item.favorite}
                aria-label={item.favorite ? 'Kein Lieblingsteil mehr' : 'Als Lieblingsteil markieren'}
                onClick={() => update({ favorite: !item.favorite })}
                className={`absolute top-3 right-3 grid size-12 place-items-center rounded-full bg-surface text-2xl shadow-soft ${item.favorite ? 'text-accent' : 'text-muted'}`}
              >
                <MaterialIcon name={item.favorite ? 'favorite_filled' : 'favorite'} />
              </button>
            </div>
            {/* the cutout is what the try-on and the recognition see, so a hanger in it costs quality everywhere */}
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={redo.busy} // the new cutout would replace whatever she wipes meanwhile
                onClick={() => setErasing(true)}
                className="min-h-11 flex-1 rounded-full border border-border px-5 font-medium active:bg-surface-2 disabled:opacity-50"
              >
                Bild ausbessern
              </button>
              {/* her safety net: the original photo is still there, so a cutout she wiped too far is never final */}
              <button
                type="button"
                disabled={redo.busy}
                onClick={() => {
                  if (!redo.asked) return setRedo({ asked: true, busy: false })
                  setRedo({ asked: false, busy: true })
                  void (async () => {
                    try {
                      const photo = await imagesRepo(db).get(item.photoOriginalId)
                      if (!photo) throw new Error('Das Originalfoto ist nicht mehr da. Fotografiere das Teil bitte neu.')
                      const { cutout, thumbnail } = await prepareCutout(photo)
                      await repo.replaceCutout(item.id, cutout, thumbnail, Date.now())
                      setRedo({ asked: false, busy: false })
                    } catch (e) {
                      setRedo({ asked: false, busy: false, error: e instanceof Error ? e.message : 'Das hat nicht geklappt. Versuch es noch einmal.' })
                    }
                  })()
                }}
                className="min-h-11 rounded-full border border-border px-5 font-medium active:bg-surface-2 disabled:opacity-50"
              >
                {redo.busy ? 'Moment …' : redo.asked ? 'Vom Original neu? Nochmal tippen' : 'Neu freistellen'}
              </button>
            </div>
            <ModelDownloadHint />
            {redo.error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{redo.error}</p>}
          </div>
        )}

        <section className="rounded-card bg-surface p-4 shadow-soft">
          <p>
            {item.wearCount === 0
              ? 'Noch nie getragen.'
              : `${item.wearCount}× getragen, zuletzt am ${formatDate(item.lastWornAt ?? item.updatedAt)}.`}
          </p>
          <p className="mt-1 text-sm text-muted">
            {outfitCount ? `In ${outfitCount} ${outfitCount === 1 ? 'Outfit' : 'Outfits'}.` : 'Noch in keinem gespeicherten Outfit.'}
          </p>
          {inWardrobe && (
            <button
              type="button"
              disabled={!!wornToday}
              onClick={() => void wearRepo(db).log([item.id], today, Date.now())}
              className="mt-3 min-h-12 w-full rounded-full bg-accent px-5 font-medium text-on-accent shadow-soft active:scale-[0.98] disabled:bg-accent-soft disabled:text-text disabled:shadow-none"
            >
              {wornToday ? 'Heute getragen – erledigt' : 'Heute getragen'}
            </button>
          )}
          {/* "Mischen" with this piece locked already answers "was passt dazu?"; this just makes it findable */}
          {inWardrobe && focusRow(item) && (
            <button
              type="button"
              onClick={() => void navigate(`/kombinieren?${FOCUS_PARAM}=${item.id}`)}
              className="mt-2 min-h-12 w-full rounded-full border border-border px-5 font-medium active:scale-[0.98]"
            >
              Outfits mit diesem Teil
            </button>
          )}
        </section>

        <TagEditor value={item} onChange={(patch) => update({ ...patch, userEdited: true })} />

        <section className="flex flex-wrap gap-3 border-t border-border pt-6">
          {inWardrobe ? (
            <button type="button" className={btn} onClick={() => update({ status: 'archived' })}>
              Archivieren
            </button>
          ) : (
            <>
              <button type="button" className={btn} onClick={() => update({ status: 'active' })}>
                Zurück in den Schrank
              </button>
              {/* sorted out is a decision in progress: archiving is the next step, not a detour through the wardrobe */}
              {sortedOut && (
                <button type="button" className={btn} onClick={() => update({ status: 'archived' })}>
                  Archivieren
                </button>
              )}
            </>
          )}
          {!confirmDelete ? (
            <button type="button" className={`${btn} text-red-700 dark:text-red-300`} onClick={() => setConfirmDelete(true)}>
              Löschen
            </button>
          ) : (
            <div className="w-full rounded-card bg-surface p-4 shadow-soft" role="alertdialog" aria-label="Löschen bestätigen">
              <p className="font-medium">Wirklich löschen?</p>
              <p className="mt-1 text-sm text-muted">Das Teil und seine Fotos sind dann weg. Archivieren hebt es stattdessen auf.</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="min-h-12 rounded-full bg-red-700 px-5 font-medium text-white active:scale-[0.98]"
                  onClick={() => void repo.remove(item.id).then(() => navigate('/schrank', { replace: true }))}
                >
                  Endgültig löschen
                </button>
                <button type="button" className={btn} onClick={() => setConfirmDelete(false)}>
                  Abbrechen
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Page>
  )
}
