import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { formatNumber } from '../../lib/format'
import { PROFILE_LABELS } from '../../lib/labels'
import { listModels } from '../../services/openrouter/client'
import { getModels } from '../../services/openrouter/settings'
import type { ProfileFeatures } from '../../types/domain'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { useSetting } from '../settings/useSetting'
import { analyzeCents } from '../settings/models'
import type { Avatar } from '../tryon/avatar'
import { analyzePhoto, type ProfileSuggestion } from './analysis'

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

const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'

/**
 * Colour analysis from the avatar photo: the photo leaves the phone only after the hint and her explicit tap.
 * The result is a suggestion she accepts or drops.
 */
export function PhotoAnalysis({ onAccept }: { onAccept: (s: ProfileSuggestion) => void }) {
  const avatar = useSetting<Avatar>('avatar')
  const apiKeySet = useSetting<boolean>('apiKeySet')
  const cents = useCents()
  const [asked, setAsked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [suggestion, setSuggestion] = useState<ProfileSuggestion>()

  if (avatar === undefined || apiKeySet === undefined) return null
  if (avatar?.kind !== 'photo')
    return (
      <p className="mx-4 mb-4 text-sm text-muted">
        Mit einem eigenen Foto unter <Link to="/mehr/avatar" className="text-accent underline">Anprobe-Avatar</Link> kann ich deinen Farbtyp auch erkennen. Oder du trägst ihn hier unten selbst ein.
      </p>
    )

  const run = async () => {
    setBusy(true)
    setError(undefined)
    try {
      setSuggestion(await analyzePhoto(avatar.imageId))
      setAsked(false)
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

  return (
    <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
      <h2 className="mb-1 font-medium">Aus deinem Foto erkennen</h2>
      {!apiKeySet ? (
        <p className="text-sm text-muted">
          Dafür brauche ich deinen API-Key unter <Link to="/mehr/einstellungen" className="text-accent underline">Einstellungen</Link>.
        </p>
      ) : !asked ? (
        <>
          <p className="text-sm text-muted">Ich schaue mir Haut, Haare und Augen auf deinem Avatar-Foto an und schlage dir einen Farbtyp vor.</p>
          <button type="button" onClick={() => setAsked(true)} className={`${btn} mt-3 w-full border border-border bg-surface`}>
            Farbtyp erkennen …
          </button>
        </>
      ) : (
        <>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Dein Foto geht dafür einmal an OpenRouter.</li>
            <li>Am besten ein Foto bei Tageslicht, ohne Filter und mit wenig Make-up.</li>
            <li>Kostet {cents ? `etwa ${formatNumber(Math.max(cents, 0.1))} Cent` : 'ein paar Cent'}.</li>
          </ul>
          <div className="mt-3 flex gap-3">
            <button type="button" disabled={busy} onClick={() => void run()} className={`${btn} bg-accent text-on-accent shadow-soft`}>
              {busy ? 'Ich schaue …' : 'Jetzt erkennen'}
            </button>
            <button type="button" disabled={busy} onClick={() => setAsked(false)} className={`${btn} border border-border bg-surface`}>
              Abbrechen
            </button>
          </div>
        </>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </section>
  )
}
