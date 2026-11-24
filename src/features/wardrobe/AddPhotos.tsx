import { useState } from 'react'
import { db } from '../../db/db'
import { jobsRepo } from '../../db/repositories'
import { photoSource } from '../../platform'
import { queue } from '../../pipeline/appQueue'
import { resizePhoto } from '../../pipeline/images'

/** Camera and gallery buttons; every picked photo becomes a waiting job in the queue. */
export function AddPhotos() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function add(camera: boolean) {
    const files = await photoSource.pick({ camera, multiple: !camera })
    if (!files.length) return
    setBusy(true)
    setError(undefined)
    let failed = 0
    for (const file of files) {
      try {
        await jobsRepo(db).add(await resizePhoto(file), Date.now())
        void queue.kick()
      } catch {
        failed++
      }
    }
    setBusy(false)
    if (failed)
      setError(
        failed === files.length
          ? 'Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen Foto.'
          : `${failed} von ${files.length} Fotos konnte ich nicht öffnen. Die anderen sind unterwegs.`,
      )
  }

  const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'
  return (
    <div className="mx-4">
      <div className="flex gap-3">
        <button type="button" disabled={busy} onClick={() => void add(true)} className={`${btn} bg-accent text-on-accent shadow-soft`}>
          Foto aufnehmen
        </button>
        <button type="button" disabled={busy} onClick={() => void add(false)} className={`${btn} border border-border bg-surface`}>
          Aus Galerie
        </button>
      </div>
      {busy && <p className="mt-2 text-center text-sm text-muted">Fotos werden vorbereitet …</p>}
      {error && (
        <p role="alert" className="mt-2 text-center text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}
