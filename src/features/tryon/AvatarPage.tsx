import { useState } from 'react'
import { db } from '../../db/db'
import { resizePhoto } from '../../pipeline/images'
import { photoSource } from '../../platform'
import { Page } from '../../ui/Page'
import { useImageUrl } from '../../ui/useImageUrl'
import { useSetting } from '../settings/useSetting'
import { avatarRepo, type Avatar } from './avatar'
import { PlaceholderFigure } from './PlaceholderFigure'

const TIPS = [
  'Ganzer Körper von Kopf bis Fuß im Bild',
  'Gerade stehen, Arme locker neben dem Körper',
  'Helles, gleichmäßiges Licht, ruhiger Hintergrund',
  'Eng anliegende, schlichte Kleidung',
]

export function AvatarPage() {
  const avatar = useSetting<Avatar>('avatar')
  const url = useImageUrl(avatar?.kind === 'photo' ? avatar.imageId : undefined)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const pick = async (camera: boolean) => {
    const [file] = await photoSource.pick({ camera, multiple: false })
    if (!file) return
    setBusy(true)
    setError(undefined)
    try {
      await avatarRepo(db).setPhoto(await resizePhoto(file))
    } catch {
      setError('Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
    } finally {
      setBusy(false)
    }
  }

  if (avatar === undefined) return null
  const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'

  return (
    <Page title="Dein Avatar" back="/mehr">
      <div className="mx-4 mb-4 flex aspect-[3/4] items-center justify-center overflow-hidden rounded-card bg-surface-2">
        {avatar?.kind === 'photo' && url ? (
          <img src={url} alt="Dein Avatar-Foto" className="h-full w-full object-contain" />
        ) : (
          <PlaceholderFigure className={`h-4/5 ${avatar ? 'text-muted' : 'text-border'}`} />
        )}
      </div>
      <p className="mx-6 mb-4 text-sm text-muted">
        {avatar?.kind === 'photo'
          ? 'Mit diesem Foto probiere ich Outfits für dich an.'
          : avatar?.kind === 'placeholder'
            ? 'Ich nutze gerade eine neutrale Figur. Mit einem eigenen Foto siehst du, wie die Sachen an dir wirken.'
            : 'Für die Anprobe brauche ich ein Ganzkörperfoto von dir – oder du nimmst die neutrale Figur.'}
      </p>
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-2 text-sm font-medium text-muted">So wird das Foto gut</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">
          Das Foto bleibt auf deinem Handy. Nur wenn du eine Anprobe startest, schicke ich es zusammen mit den Kleidungsstücken an
          OpenRouter, damit das Bild entstehen kann.
        </p>
      </section>
      {error && <p className="mx-6 mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="mx-4 flex gap-3">
        <button type="button" disabled={busy} onClick={() => void pick(true)} className={`${btn} bg-accent text-on-accent shadow-soft`}>
          {avatar?.kind === 'photo' ? 'Neues Foto' : 'Foto aufnehmen'}
        </button>
        <button type="button" disabled={busy} onClick={() => void pick(false)} className={`${btn} border border-border bg-surface`}>
          Aus Galerie
        </button>
      </div>
      {avatar?.kind !== 'placeholder' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void avatarRepo(db).setPlaceholder()}
          className="mx-4 mt-3 min-h-12 w-[calc(100%-2rem)] rounded-full font-medium text-accent active:bg-surface-2"
        >
          {avatar ? 'Foto löschen, neutrale Figur nehmen' : 'Neutrale Figur nehmen'}
        </button>
      )}
    </Page>
  )
}
