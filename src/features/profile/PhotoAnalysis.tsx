import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { formatNumber } from '../../lib/format'
import { PROFILE_LABELS } from '../../lib/labels'
import { photoSource } from '../../platform'
import { listModels } from '../../services/openrouter/client'
import { getModels } from '../../services/openrouter/settings'
import type { ProfileFeatures } from '../../types/domain'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { useImageUrl } from '../../ui/useImageUrl'
import { useSetting } from '../settings/useSetting'
import { analyzeCents } from '../settings/models'
import type { Avatar } from '../tryon/avatar'
import { analyzePhoto, avatarPhoto, type ProfileSuggestion } from './analysis'

/** Rough cents for one analysis with the chosen model; null if the price list is not reachable. */
function useCents() {
  const [cents, setCents] = useState<number | null>()
  useEffect(() => {
    let live = true
    Promise.all([getModels(), listModels()]).then(
      ([{ analyze }, models]) => {
        const m = models.find((x) => x.id === analyze)
        if (live) setCents(m ? analyzeCents(m) : null)
      },
      () => live && setCents(null),
    )
    return () => void (live = false)
  }, [])
  return cents
}

const TIPS = ['Nah dran: Gesicht, Haare und Augen gut sichtbar', 'Tageslicht, am besten am Fenster', 'Kein Filter, möglichst wenig Make-up']

const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-4 font-medium active:scale-[0.98] disabled:opacity-50'

/** Which photo goes to the analysis: a close-up she takes or picks just for this (never stored), or her avatar photo. */
type Choice = { kind: 'upload'; blob: Blob; url: string } | { kind: 'avatar'; imageId: string }

/**
 * Colour analysis from a photo: the photo leaves the phone only after the hint, her choice of photo and an explicit tap.
 * The result is a suggestion she accepts or drops.
 */
export function PhotoAnalysis({ onAccept }: { onAccept: (s: ProfileSuggestion) => void }) {
  const avatar = useSetting<Avatar>('avatar')
  const apiKeySet = useSetting<boolean>('apiKeySet')
  const cents = useCents()
  const [open, setOpen] = useState(false)
  const [choice, setChoiceState] = useState<Choice>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [suggestion, setSuggestion] = useState<ProfileSuggestion>()
  const avatarUrl = useImageUrl(choice?.kind === 'avatar' ? choice.imageId : undefined)

  if (avatar === undefined || apiKeySet === undefined) return null

  // shortcut: the preview URL of a picked photo leaks if she leaves the page before choosing again; a few hundred KB until reload
  const setChoice = (next?: Choice) => {
    if (choice?.kind === 'upload') URL.revokeObjectURL(choice.url)
    setChoiceState(next)
  }

  const pick = async (camera: boolean) => {
    const [file] = await photoSource.pick({ camera, multiple: false })
    if (file) {
      setError(undefined)
      setChoice({ kind: 'upload', blob: file, url: URL.createObjectURL(file) })
    }
  }
  const run = async () => {
    if (!choice) return
    setBusy(true)
    setError(undefined)
    try {
      const photo = choice.kind === 'upload' ? choice.blob : await avatarPhoto(choice.imageId)
      setSuggestion(await analyzePhoto(photo))
      setOpen(false)
      setChoice()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Das hat nicht geklappt. Versuch es später noch einmal.')
    } finally {
      setBusy(false)
    }
  }

  if (suggestion) {
    const f = suggestion.features
    const summary = (Object.keys(f) as (keyof ProfileFeatures)[])
      .filter((k) => k !== 'colorType')
      .map((k) => `${PROFILE_LABELS[k].title}: ${(PROFILE_LABELS[k].values as Record<string, string>)[f[k]]}`)
    return (
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <div className="mb-2 flex items-center gap-2">
          <ClaudiaAvatar className="size-8" />
          <p className="font-medium">Ich glaube, du bist ein {PROFILE_LABELS.colorType.values[f.colorType]}typ.</p>
        </div>
        <p className="text-sm text-muted">{summary.join(' · ')}</p>
        {suggestion.analysis && <p className="mt-3 whitespace-pre-line text-sm">{suggestion.analysis}</p>}
        <div className="mt-4 flex gap-3">
          <button type="button" onClick={() => (onAccept(suggestion), setSuggestion(undefined))} className={`${btn} bg-accent text-on-accent shadow-soft`}>
            Passt
          </button>
          <button type="button" onClick={() => setSuggestion(undefined)} className={`${btn} border border-border bg-surface`}>
            Lieber nicht
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Stimmt nur etwas nicht? Nimm „Passt“ und tipp unten an, was du ändern willst.</p>
      </section>
    )
  }

  const preview = choice?.kind === 'upload' ? choice.url : avatarUrl
  return (
    <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
      <h2 className="mb-1 font-medium">Aus einem Foto erkennen</h2>
      {!apiKeySet ? (
        <p className="text-sm text-muted">
          Dafür brauche ich deinen API-Key unter <Link to="/mehr/einstellungen" className="text-accent underline">Einstellungen</Link>.
        </p>
      ) : !open ? (
        <>
          <p className="text-sm text-muted">Ich schaue mir Haut, Haare und Augen auf einem Foto von dir an und schlage dir einen Farbtyp vor.</p>
          <button type="button" onClick={() => setOpen(true)} className={`${btn} mt-3 w-full border border-border bg-surface`}>
            Farbtyp erkennen …
          </button>
        </>
      ) : !choice ? (
        <>
          <p className="mb-2 text-sm">Am besten geht ein eigenes Nahfoto:</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {TIPS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="mt-3 flex gap-3">
            <button type="button" onClick={() => void pick(true)} className={`${btn} bg-accent text-on-accent shadow-soft`}>
              Foto aufnehmen
            </button>
            <button type="button" onClick={() => void pick(false)} className={`${btn} border border-border bg-surface`}>
              Aus Galerie
            </button>
          </div>
          {avatar?.kind === 'photo' && (
            <button
              type="button"
              onClick={() => setChoice({ kind: 'avatar', imageId: avatar.imageId })}
              className="mt-2 min-h-12 w-full rounded-full text-sm font-medium text-accent active:bg-surface-2"
            >
              Mein Avatar-Foto nehmen
            </button>
          )}
          <button type="button" onClick={() => setOpen(false)} className="min-h-12 w-full rounded-full text-sm text-muted active:bg-surface-2">
            Abbrechen
          </button>
        </>
      ) : (
        <>
          {preview && <img src={preview} alt="Dein Foto für die Farbanalyse" className="mx-auto mb-3 max-h-56 rounded-2xl object-contain" />}
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Dieses Foto geht dafür einmal an OpenRouter.</li>
            <li>{choice.kind === 'upload' ? 'Ich speichere es nicht, es ist nur für diese Analyse.' : 'Es ist dein Avatar-Foto für die Anprobe.'}</li>
            <li>Kostet {cents ? `etwa ${formatNumber(Math.max(cents, 0.1))} Cent` : 'ein paar Cent'}.</li>
          </ul>
          <div className="mt-3 flex gap-3">
            <button type="button" disabled={busy} onClick={() => void run()} className={`${btn} bg-accent text-on-accent shadow-soft`}>
              {busy ? 'Ich schaue …' : 'Jetzt erkennen'}
            </button>
            <button type="button" disabled={busy} onClick={() => setChoice()} className={`${btn} border border-border bg-surface`}>
              Anderes Foto
            </button>
          </div>
        </>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </section>
  )
}
