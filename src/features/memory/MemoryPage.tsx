import { useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { Page } from '../../ui/Page'
import { useSetting } from '../settings/useSetting'
import { applyStep, changedKnobs, knobText } from './knobs'
import { MAX_NOTE_LENGTH, sanitizeNotes, type Note } from './notes'
import { MaterialIcon } from '../../ui/MaterialIcon'

const TARGET_LABELS: Record<Note['target'], string> = { chat: 'Im Chat', anprobe: 'Bei der Anprobe' }

/** "Was Claudia sich merkt": her notes and changed knobs, editable, deletable, resettable. */
export function MemoryPage() {
  const rawNotes = useSetting<unknown>('claudiaNotes')
  const tuning = useSetting<unknown>('tuning')
  const [confirmReset, setConfirmReset] = useState(false)

  if (rawNotes === undefined || tuning === undefined) return null
  const notes = sanitizeNotes(rawNotes)
  const knobs = changedKnobs(tuning)
  const repo = settingsRepo(db)
  const saveNotes = (next: Note[]) => void repo.set('claudiaNotes', next)
  const reset = () => {
    void db.settings.bulkDelete(['claudiaNotes', 'tuning'])
    setConfirmReset(false)
  }

  return (
    <Page title="Was Claudia sich merkt" back="/mehr">
      <p className="mx-6 mb-4 text-sm text-muted">
        Wenn du Claudia im Chat sagst, wie sie anders vorschlagen soll, fragt sie dich und merkt es sich hier. Ihre festen Regeln bleiben immer gleich.
      </p>

      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-3 font-medium">Notizen</h2>
        {!notes.length && <p className="text-sm text-muted">Noch nichts. Sag Claudia z. B. „Merk dir: ich mag es lieber schlicht, ohne große Muster“.</p>}
        <ul className="space-y-3">
          {notes.map((n) => (
            <li key={n.id}>
              <span className="text-xs text-muted">{TARGET_LABELS[n.target]}</span>
              <div className="flex items-start gap-2">
                <textarea
                  defaultValue={n.text}
                  maxLength={MAX_NOTE_LENGTH}
                  rows={2}
                  aria-label="Notiz bearbeiten"
                  onBlur={(e) => {
                    const text = e.target.value.trim()
                    if (text && text !== n.text) saveNotes(notes.map((x) => (x.id === n.id ? { ...x, text } : x)))
                  }}
                  className="min-h-11 flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-base"
                />
                <button
                  type="button"
                  onClick={() => saveNotes(notes.filter((x) => x.id !== n.id))}
                  aria-label="Notiz löschen"
                  className="grid size-11 shrink-0 place-items-center rounded-full text-lg active:bg-surface-2"
                >
                  <MaterialIcon name="close" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-3 font-medium">So schlägt Claudia vor</h2>
        {!knobs.length && <p className="text-sm text-muted">Alles wie am Anfang.</p>}
        <ul className="space-y-1">
          {knobs.map(([k, m]) => (
            <li key={k} className="flex min-h-11 items-center gap-2">
              <span className="flex-1 text-sm">{knobText(k, m)}</span>
              <button
                type="button"
                onClick={() => void repo.set('tuning', applyStep(tuning, k, 'standard'))}
                className="min-h-11 rounded-full px-3 text-sm text-accent active:bg-surface-2"
              >
                Zurücksetzen
              </button>
            </li>
          ))}
        </ul>
      </section>

      {(notes.length > 0 || knobs.length > 0) && (
        <button
          type="button"
          onClick={() => (confirmReset ? reset() : setConfirmReset(true))}
          className="mx-4 min-h-12 w-[calc(100%-2rem)] rounded-full font-medium text-accent active:bg-surface-2"
        >
          {confirmReset ? 'Wirklich alles vergessen? Nochmal tippen' : 'Alles zurücksetzen'}
        </button>
      )}
    </Page>
  )
}
