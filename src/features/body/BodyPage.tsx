import { useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { BODY_LABELS, MEASURE_LABELS } from '../../lib/labels'
import { BODY_FIELDS, MEASURES, type BodyFeatures, type BodyProfile, type Measure } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { OnOff } from '../../ui/OnOff'
import { Page } from '../../ui/Page'
import { useSetting } from '../settings/useSetting'
import { AGE, MEASURE_FIELDS, sanitizeBody } from './body'

// module-level so the React purity lint does not mistake event handlers for render code
const clock = () => Date.now()
const thisYear = () => new Date().getFullYear()
const FIELDS = Object.keys(BODY_FIELDS) as (keyof BodyFeatures)[]
type Numbers = Measure | 'birthYear'

/** "Figur & Maße": rough body profile for Claudia's cut tips in the chat. Every field optional and deletable. */
export function BodyPage() {
  const raw = useSetting<unknown>('body')
  const inChat = useSetting<boolean>('bodyInChat')
  const [error, setError] = useState<Partial<Record<Numbers, string>>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)
  if (raw === undefined || inChat === undefined) return null

  const body = sanitizeBody(raw, thisYear())
  const repo = settingsRepo(db)
  const save = (patch: Partial<BodyProfile>) => {
    const next = sanitizeBody({ ...body, ...patch, updatedAt: clock() }, thisYear())
    void (next ? repo.set('body', next) : db.settings.delete('body'))
  }
  const toggle = (f: keyof BodyFeatures, v: string) => save({ [f]: body?.[f] === v ? undefined : v })
  const number = (f: Numbers, text: string, min: number, max: number, message: string) => {
    const n = Number(text)
    if (text.trim() && !(Number.isInteger(n) && n >= min && n <= max)) return setError({ ...error, [f]: message })
    setError({ ...error, [f]: undefined })
    if ((text.trim() ? n : undefined) !== body?.[f]) save({ [f]: text.trim() ? n : undefined })
  }
  const remove = () => {
    void db.settings.delete('body')
    setConfirmDelete(false)
  }

  const year = thisYear()
  const field = 'mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-base text-text'
  return (
    <Page title="Figur & Maße" back="/mehr">
      <p className="mx-4 mb-4 text-sm text-muted">
        Damit kann Claudia dir sagen, welche Schnitte dir schmeicheln, und dich bei der Anprobe richtig zeichnen. Alles ist freiwillig, grob reicht. Es geht nur mit
        deinen Fragen an Claudia und deinen Anprobe-Bildern (über OpenRouter) und bleibt sonst auf diesem Handy.
      </p>

      <section className="mx-4 mb-5">
        <h3 className="mb-1 text-sm font-medium text-muted">Maße in cm</h3>
        <p className="mb-3 text-xs text-muted">
          Damit zeichnet Claudia dich bei der Anprobe in deinen Proportionen und weiß, wie lang ein Teil an dir sitzt. Miss über leichter Kleidung, das Bandmaß liegt
          locker an. Jedes Feld ist freiwillig.
        </p>
        <div className="space-y-3">
          {MEASURE_FIELDS.map((m) => {
            const { label, guide, example } = MEASURE_LABELS[m]
            const { min, max } = MEASURES[m]
            return (
              <div key={m}>
                <label className="flex items-center gap-3 text-sm font-medium">
                  <span className="flex-1">{label}</span>
                  <input
                    key={`${m}${body?.[m]}`}
                    type="number"
                    inputMode="numeric"
                    defaultValue={body?.[m] ?? ''}
                    placeholder={`z. B. ${example}`}
                    // the wrapping label competes with the placeholder in some readers; be explicit
                    aria-label={`${label} in cm`}
                    aria-describedby={`guide-${m}`}
                    onBlur={(e) => number(m, e.target.value, min, max, `Bitte zwischen ${min} und ${max} cm.`)}
                    className="min-h-11 w-28 rounded-xl border border-border bg-surface px-3 text-base text-text"
                  />
                </label>
                <p id={`guide-${m}`} className="mt-1 text-xs text-muted">
                  {guide}
                </p>
                {error[m] && <p className="mt-1 text-xs text-red-700 dark:text-red-300">{error[m]}</p>}
              </div>
            )
          })}
        </div>
      </section>

      <label className="mx-4 mb-5 block text-sm font-medium text-muted">
        Geburtsjahr
        <input
          key={`b${body?.birthYear}`}
          type="number"
          inputMode="numeric"
          defaultValue={body?.birthYear ?? ''}
          placeholder="z. B. 1998"
          onBlur={(e) => number('birthYear', e.target.value, year - AGE.max, year - AGE.min, 'Bitte ein Jahr wie 1998.')}
          className={`${field} max-w-40`}
        />
        {error.birthYear && <span className="mt-1 block text-xs text-red-700 dark:text-red-300">{error.birthYear}</span>}
      </label>

      <div className="mx-4 space-y-5">
        {FIELDS.map((f) => {
          const labels = BODY_LABELS[f].values as Record<string, { label: string; hint: string }>
          const chosen = body?.[f]
          return (
            <div key={f}>
              <h3 className="mb-2 text-sm font-medium text-muted">{BODY_LABELS[f].title}</h3>
              <div className="flex flex-wrap gap-2">
                {BODY_FIELDS[f].map((v) => (
                  <Chip key={v} selected={chosen === v} onClick={() => toggle(f, v)}>
                    {labels[v]!.label}
                  </Chip>
                ))}
              </div>
              {chosen && labels[chosen]!.hint && <p className="mt-1 text-xs text-muted">{labels[chosen]!.hint}</p>}
            </div>
          )
        })}
      </div>

      {body && (
        <section className="mx-4 mt-6 rounded-card bg-surface p-4 shadow-soft">
          <OnOff label="Im Chat mit Claudia verwenden" value={inChat !== false} onChange={(v) => void repo.set('bodyInChat', v)} />
        </section>
      )}

      {body && (
        <button
          type="button"
          onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
          className="mx-4 mt-4 min-h-12 w-[calc(100%-2rem)] rounded-full font-medium text-accent active:bg-surface-2"
        >
          {confirmDelete ? 'Wirklich alles löschen? Nochmal tippen' : 'Alles löschen'}
        </button>
      )}
    </Page>
  )
}
