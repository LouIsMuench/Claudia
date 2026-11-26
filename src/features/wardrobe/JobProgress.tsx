import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import type { JobStatus } from '../../types/domain'
import { ModelDownloadHint } from '../../ui/ModelDownloadHint'

// [singular, plural]
const LABELS: Record<Exclude<JobStatus, 'failed'>, [string, string]> = {
  waiting: ['wartet', 'warten'],
  segmenting: ['wird freigestellt', 'werden freigestellt'],
  classifying: ['wird analysiert', 'werden analysiert'],
  review: ['zur Prüfung', 'zur Prüfung'],
}

/** Compact queue status; the user can keep working while it runs. */
export function JobProgress({ onRetry }: { onRetry: (id: string) => void }) {
  const jobs = useLiveQuery(() => db.jobs.orderBy('createdAt').toArray())
  if (!jobs?.length) return null

  const counts = new Map<JobStatus, number>()
  for (const j of jobs) counts.set(j.status, (counts.get(j.status) ?? 0) + 1)
  const failed = jobs.filter((j) => j.status === 'failed')
  const blocked = jobs.find((j) => j.status === 'classifying' && j.error)

  return (
    <section className="mx-4 mt-4 rounded-card bg-surface p-4 shadow-soft" aria-live="polite">
      <h2 className="font-medium">
        {jobs.length === 1 ? '1 Foto in Arbeit' : `${jobs.length} Fotos in Arbeit`}
      </h2>
      <ul className="mt-1 text-sm text-muted">
        {(Object.keys(LABELS) as (keyof typeof LABELS)[])
          .filter((s) => counts.get(s))
          .map((s) => (
            <li key={s}>
              {counts.get(s)} {LABELS[s][counts.get(s) === 1 ? 0 : 1]}
            </li>
          ))}
      </ul>
      <ModelDownloadHint />
      {!!counts.get('review') && (
        <Link
          to="/schrank/pruefen"
          className="mt-3 inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-on-accent active:scale-[0.98]"
        >
          Jetzt prüfen
        </Link>
      )}
      {blocked && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">{blocked.error}</p>}
      {failed.map((j) => (
        <div key={j.id} className="mt-3 flex items-center gap-3 text-sm">
          <p className="flex-1 text-red-700 dark:text-red-300">{j.error ?? 'Etwas ist schiefgegangen.'}</p>
          <button
            type="button"
            onClick={() => onRetry(j.id)}
            className="min-h-11 shrink-0 rounded-full border border-border px-4 font-medium active:bg-surface-2"
          >
            Erneut versuchen
          </button>
        </div>
      ))}
    </section>
  )
}
