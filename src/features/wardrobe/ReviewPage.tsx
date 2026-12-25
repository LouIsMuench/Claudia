import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../db/db'
import { jobsRepo } from '../../db/repositories'
import { CATEGORY_LABELS } from '../../lib/labels'
import type { Id, ItemTags } from '../../types/domain'
import { BottomBar } from '../../ui/BottomBar'
import { Cutout } from '../../ui/Cutout'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { CutoutEraser } from './CutoutEraser'
import { TagEditor } from './TagEditor'

/** Review one photo after another: big cutout, all tags as chips, "Passt" saves and moves on. */
export function ReviewPage() {
  const jobs = useLiveQuery(() => db.jobs.where('status').equals('review').sortBy('createdAt'))
  const pending = useLiveQuery(() => db.jobs.where('status').noneOf(['review', 'failed']).count())
  const [edits, setEdits] = useState<{ jobId: Id; tags: ItemTags }>()
  const [busy, setBusy] = useState(false)
  const [erasing, setErasing] = useState<Id>()

  if (!jobs) return null
  const job = jobs[0]
  if (!job?.draft)
    return (
      <Page title="Prüfen" back="/schrank">
        <EmptyState
          title={pending ? 'Gleich geht’s weiter' : 'Alles geprüft!'}
          text={
            pending
              ? `Ich arbeite noch an ${pending === 1 ? 'einem Foto' : `${pending} Fotos`}. Sobald eins fertig ist, erscheint es hier.`
              : 'Deine neuen Teile hängen jetzt im Schrank.'
          }
          action={{ label: 'Zum Schrank', to: '/schrank' }}
        />
      </Page>
    )

  const tags = edits?.jobId === job.id ? edits.tags : (job.draft as ItemTags)

  async function act(save: boolean) {
    setBusy(true)
    try {
      if (save) await jobsRepo(db).save(job!.id, tags, edits?.jobId === job!.id, Date.now())
      else await jobsRepo(db).discard(job!.id)
      setEdits(undefined)
      window.scrollTo({ top: 0 })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page title={jobs.length > 1 ? `Prüfen · noch ${jobs.length}` : 'Prüfen'} back="/schrank">
      <div className="px-4 pb-28">
        {erasing === job.cutoutId && job.cutoutId ? (
          <CutoutEraser
            imageId={job.cutoutId}
            originalId={job.sourceImageId}
            onCancel={() => setErasing(undefined)}
            onDone={async (cutout, thumbnail) => {
              await jobsRepo(db).replaceCutout(job.id, cutout, thumbnail)
              setErasing(undefined)
            }}
          />
        ) : (
          <>
            <Cutout key={job.cutoutId} imageId={job.cutoutId} alt={CATEGORY_LABELS[tags.category]} className="aspect-square w-full" />
            {job.cutoutId && (
              <button
                type="button"
                onClick={() => setErasing(job.cutoutId)}
                className="mt-2 min-h-11 w-full rounded-full border border-border px-5 font-medium active:bg-surface-2"
              >
                Bild ausbessern
              </button>
            )}
          </>
        )}
        <p className="mt-4 mb-5 text-muted">Stimmt alles? Tipp an, was nicht passt.</p>
        <TagEditor key={job.id} value={tags} onChange={(patch) => setEdits({ jobId: job.id, tags: { ...tags, ...patch } })} />
      </div>
      <BottomBar>
        <div className="flex gap-3 px-4 pb-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void act(false)}
            className="min-h-12 rounded-full border border-border px-5 font-medium active:scale-[0.98] disabled:opacity-50"
          >
            Verwerfen
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void act(true)}
            className="min-h-12 flex-1 rounded-full bg-accent px-5 font-medium text-on-accent shadow-soft active:scale-[0.98] disabled:opacity-50"
          >
            {jobs.length > 1 ? 'Passt – weiter' : 'Passt'}
          </button>
        </div>
      </BottomBar>
    </Page>
  )
}
