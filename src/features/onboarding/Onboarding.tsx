import { useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import type { StyleProfile } from '../../types/domain'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { ApiKeyForm } from '../settings/ApiKeyForm'
import { saveStyle } from '../style/style'
import { StyleChooser } from '../style/StyleChooser'

/** First start: say hello, ask what she likes to wear (skippable), then the API key (the only thing she has to set up). */
export function Onboarding() {
  const [step, setStep] = useState<'style' | 'key'>('style')
  const [style, setStyle] = useState<Pick<StyleProfile, 'likes' | 'avoid'>>({ likes: [], avoid: [] })
  const done = () => void settingsRepo(db).set('onboarded', true)
  const chosen = style.likes.length + style.avoid.length > 0
  const next = () => {
    if (chosen) void saveStyle(style, undefined)
    setStep('key')
  }

  return (
    <section className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+3rem)] pb-10">
      <ClaudiaAvatar className="size-16" />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Hallo, ich bin Claudia!</h1>
        <p className="mt-3 text-muted">
          {step === 'style'
            ? 'Erzähl mir kurz, was du magst – dann passen meine Tipps von Anfang an besser zu dir. Du kannst das später unter Mehr → Mein Stil ändern.'
            : 'Fotografier deine Kleidung, ich stelle sie frei, sortiere sie ein und stelle dir jeden Tag Outfits passend zum Wetter zusammen. Deine Fotos bleiben auf diesem Handy.'}
        </p>
      </div>
      {step === 'style' ? (
        <>
          <StyleChooser value={style} onChange={setStyle} />
          <button
            type="button"
            onClick={next}
            className="min-h-12 rounded-full bg-accent px-5 font-medium text-on-accent shadow-soft active:scale-[0.98]"
          >
            {chosen ? 'Weiter' : 'Überspringen'}
          </button>
        </>
      ) : (
        <>
          <div className="rounded-card bg-surface p-4 shadow-soft">
            <ApiKeyForm onSaved={done} />
          </div>
          <button type="button" onClick={done} className="min-h-11 self-center px-4 text-muted underline">
            Später einrichten
          </button>
        </>
      )}
    </section>
  )
}
