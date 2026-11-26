import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useParams } from 'react-router'
import { db } from '../../db/db'
import { wearRepo } from '../../db/repositories'
import { dayLabel } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import { photoSource } from '../../platform'
import { resizePhoto } from '../../pipeline/images'
import type { Id } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'
import { Page } from '../../ui/Page'
import { useImageUrl } from '../../ui/useImageUrl'

const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full border border-border bg-surface px-5 font-medium active:scale-[0.98] disabled:opacity-50'

/** Memory of a worn day (Phase 7.3): photos and a free note on the wear log. */
export function DayMemoryPage() {
  const { id = '' } = useParams()
  const log = useLiveQuery(() => db.wearLogs.get(id), [id])
  const items = useLiveQuery(async () => (log ? (await db.items.bulkGet(log.itemIds)).filter((i) => !!i) : []), [log?.itemIds.join()])
  const [note, setNote] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  if (log === undefined || !items) return <Page title="Erinnerung" back="/kalender">{null}</Page>

  const addPhotos = async (camera: boolean) => {
    const files = await photoSource.pick({ camera, multiple: !camera })
    setBusy(true)
    setError(undefined)
    try {
      for (const file of files) await wearRepo(db).addPhoto(id, await resizePhoto(file))
    } catch {
      setError('Ein Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page title="Erinnerung" back="/kalender">
      <div className="flex flex-col gap-5 px-4 pb-8">
        <p className="text-muted">{dayLabel(log.date)}</p>
        <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {items.map((i) => (
            <li key={i.id}>
              <Cutout imageId={i.thumbnailId} alt={CATEGORY_LABELS[i.category]} className="size-20" />
            </li>
          ))}
        </ul>

        <label className="flex flex-col gap-2">
          <span className="font-semibold">Notiz</span>
          <textarea
            value={note ?? log.note ?? ''}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => note !== undefined && void wearRepo(db).setNote(id, note)}
            placeholder="Wo warst du, mit wem?"
            rows={3}
            className="rounded-card border border-border bg-surface p-3"
          />
        </label>

        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Fotos</h2>
          {(log.photoIds?.length ?? 0) > 0 && (
            <ul className="grid grid-cols-2 gap-2">
              {log.photoIds!.map((p) => (
                <MemoryPhoto key={p} logId={id} photoId={p} />
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => void addPhotos(true)} className={btn}>
              Foto aufnehmen
            </button>
            <button type="button" disabled={busy} onClick={() => void addPhotos(false)} className={btn}>
              Aus der Galerie
            </button>
          </div>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </section>
      </div>
    </Page>
  )
}

function MemoryPhoto({ logId, photoId }: { logId: Id; photoId: Id }) {
  const url = useImageUrl(photoId)
  const [confirm, setConfirm] = useState(false)
  return (
    <li className="flex flex-col gap-1">
      {url && <img src={url} alt="Erinnerungsfoto" className="aspect-square w-full rounded-card object-cover" />}
      <button
        type="button"
        onClick={() => (confirm ? void wearRepo(db).removePhoto(logId, photoId) : setConfirm(true))}
        className="min-h-11 rounded-full text-sm text-muted active:bg-surface-2"
      >
        {confirm ? 'Wirklich löschen? Nochmal tippen' : 'Foto löschen'}
      </button>
    </li>
  )
}
