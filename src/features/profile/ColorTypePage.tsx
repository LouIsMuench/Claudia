import { useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { COLOR_TYPE_HINTS, PROFILE_LABELS } from '../../lib/labels'
import { PROFILE_FIELDS, type ColorProfile, type ProfileFeatures } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { Page } from '../../ui/Page'
import { useSetting } from '../settings/useSetting'
import type { ProfileSuggestion } from './analysis'
import { PhotoAnalysis } from './PhotoAnalysis'

// module-level so the React purity lint does not mistake event handlers for render code
const clock = () => Date.now()
const FIELDS = Object.keys(PROFILE_FIELDS) as (keyof ProfileFeatures)[]
const complete = (p: Partial<ProfileFeatures>): p is ProfileFeatures => FIELDS.every((f) => p[f] !== undefined)

function OnOff({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <span className="flex shrink-0 gap-2">
        <Chip selected={value} onClick={() => onChange(true)}>
          An
        </Chip>
        <Chip selected={!value} onClick={() => onChange(false)}>
          Aus
        </Chip>
      </span>
    </div>
  )
}

/** "Mein Farbtyp": show, change by hand, switch its effect off, delete. */
export function ColorTypePage() {
  const profile = useSetting<ColorProfile>('profile')
  const inChat = useSetting<boolean>('profileInChat')
  const inEngine = useSetting<boolean>('profileInEngine')
  const [draft, setDraft] = useState<Partial<ProfileFeatures>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (profile === undefined || inChat === undefined || inEngine === undefined) return null
  const shown: Partial<ProfileFeatures> = profile ?? draft
  const repo = settingsRepo(db)

  const choose = (patch: Partial<ProfileFeatures>) => {
    const next = { ...shown, ...patch }
    // a profile is only saved once every row has a value; a change by hand makes it manual
    if (complete(next)) void repo.set('profile', { ...next, source: 'manual', updatedAt: clock() } satisfies ColorProfile)
    else setDraft(next)
  }
  const accept = ({ features, analysis }: ProfileSuggestion) =>
    void repo.set('profile', { ...features, ...(analysis ? { analysis } : {}), source: 'photo', updatedAt: clock() } satisfies ColorProfile)
  const remove = () => {
    void db.settings.delete('profile')
    setDraft({})
    setConfirmDelete(false)
  }

  return (
    <Page title="Mein Farbtyp" back="/mehr">
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        {profile ? (
          <>
            <p className="text-lg font-medium">{PROFILE_LABELS.colorType.values[profile.colorType]}typ</p>
            <p className="mt-1 text-sm text-muted">Dir stehen Farben, die {COLOR_TYPE_HINTS[profile.colorType]} sind.</p>
            <p className="mt-2 text-xs text-muted">{profile.source === 'photo' ? 'Aus deinem Foto erkannt und von dir bestätigt.' : 'Von dir eingetragen.'}</p>
            {profile.analysis && (
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-accent">Deine Farbanalyse lesen</summary>
                <p className="whitespace-pre-line text-sm">{profile.analysis}</p>
                {profile.source === 'manual' && <p className="mt-2 text-xs text-muted">Die Analyse stammt aus deinem Foto. Wo du oben etwas geändert hast, gilt deine Auswahl.</p>}
              </details>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">
            Noch kein Farbtyp. Wähl in jeder Zeile aus, was zu dir passt – sobald alles ausgewählt ist, merke ich ihn mir.
          </p>
        )}
      </section>

      <PhotoAnalysis onAccept={accept} />

      <div className="mx-4 space-y-5">
        {FIELDS.map((f) => (
          <div key={f}>
            <h3 className="mb-2 text-sm font-medium text-muted">{PROFILE_LABELS[f].title}</h3>
            <div className="flex flex-wrap gap-2">
              {PROFILE_FIELDS[f].map((v) => (
                <Chip key={v} selected={shown[f] === v} onClick={() => choose({ [f]: v })}>
                  {(PROFILE_LABELS[f].values as Record<string, string>)[v]}
                </Chip>
              ))}
            </div>
          </div>
        ))}
      </div>

      {profile && (
        <section className="mx-4 mt-6 space-y-3 rounded-card bg-surface p-4 shadow-soft">
          <h2 className="text-sm font-medium text-muted">Wofür ich deinen Farbtyp nutze</h2>
          <OnOff label="Im Chat mit Claudia" value={inChat !== false} onChange={(v) => void repo.set('profileInChat', v)} />
          <OnOff label="Bei meinen Outfit-Vorschlägen" value={inEngine !== false} onChange={(v) => void repo.set('profileInEngine', v)} />
        </section>
      )}

      {profile && (
        <button
          type="button"
          onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
          className="mx-4 mt-4 min-h-12 w-[calc(100%-2rem)] rounded-full font-medium text-accent active:bg-surface-2"
        >
          {confirmDelete ? 'Wirklich löschen? Nochmal tippen' : 'Farbtyp löschen'}
        </button>
      )}
    </Page>
  )
}
