import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db } from '../../db/db'
import { formatNumber } from '../../lib/format'
import { describeCut } from '../../pipeline/appQueue'
import { listModels } from '../../services/openrouter/client'
import { getModels } from '../../services/openrouter/settings'
import { cutCents } from '../settings/models'
import { fillCuts, piecesWithoutCut } from './cutBackfill'

/** Settings card: pieces from before the cut description get one, after showing the cost; one tap is the confirmation. */
export function CutBackfill() {
  const missing = useLiveQuery(async () => piecesWithoutCut(await db.items.toArray()).length)
  const [centsEach, setCentsEach] = useState<number | null>()
  const [progress, setProgress] = useState<{ done: number; total: number }>()
  const [message, setMessage] = useState<string>()
  const stop = useRef<AbortController>(undefined)

  useEffect(() => {
    let live = true
    Promise.all([getModels(), listModels()]).then(
      ([{ classify }, models]) => {
        const m = models.find((x) => x.id === classify)
        if (live) setCentsEach(m ? cutCents(m) : null)
      },
      () => live && setCentsEach(null),
    )
    return () => void (live = false)
  }, [])

  if (missing === undefined) return null

  const start = async () => {
    stop.current = new AbortController()
    setMessage(undefined)
    try {
      const filled = await fillCuts(db, describeCut, (done, total) => setProgress({ done, total }), stop.current.signal)
      setMessage(filled === 1 ? 'Fertig: 1 Teil hat jetzt einen Schnitt.' : `Fertig: ${filled} Teile haben jetzt einen Schnitt.`)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Das hat nicht geklappt. Versuch es gleich noch einmal.')
    } finally {
      setProgress(undefined)
    }
  }

  const cost = centsEach ? `ca. ${formatNumber(Math.max(centsEach * missing, 0.01))} Cent` : 'ein paar Cent'
  return (
    <div>
      <p className="text-sm text-muted">
        Claudia kennt den Schnitt deiner Teile (z. B. „tailliert, hüftlang“) und kann dich so besser beraten.{' '}
        {missing === 0 ? 'Alle Teile haben schon einen.' : `${missing} ${missing === 1 ? 'Teil hat' : 'Teile haben'} noch keinen.`}
      </p>
      {progress ? (
        <div className="mt-3 flex items-center gap-3">
          <p className="flex-1 text-sm" role="status">
            Teil {Math.min(progress.done + 1, progress.total)} von {progress.total} …
          </p>
          <button type="button" onClick={() => stop.current?.abort()} className="min-h-11 rounded-full border border-border px-5 font-medium active:bg-surface-2">
            Anhalten
          </button>
        </div>
      ) : (
        missing > 0 && (
          <button
            type="button"
            onClick={() => void start()}
            disabled={centsEach === undefined}
            className="mt-3 min-h-11 rounded-full border border-border px-5 font-medium active:bg-surface-2 disabled:opacity-50"
          >
            Schnitte nachtragen ({cost})
          </button>
        )
      )}
      {message && <p className="mt-2 text-sm text-muted">{message}</p>}
    </div>
  )
}
