import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { ApiKeyForm } from '../settings/ApiKeyForm'

/** First start: say hello and ask for the API key (the only thing the user has to set up). */
export function Onboarding() {
  const done = () => void settingsRepo(db).set('onboarded', true)
  return (
    <section className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+3rem)] pb-10">
      <ClaudiaAvatar className="size-16" />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Hallo, ich bin Claudia!</h1>
        <p className="mt-3 text-muted">
          Fotografier deine Kleidung, ich stelle sie frei, sortiere sie ein und stelle dir jeden Tag Outfits passend zum
          Wetter zusammen. Deine Fotos bleiben auf diesem Handy.
        </p>
      </div>
      <div className="rounded-card bg-surface p-4 shadow-soft">
        <ApiKeyForm onSaved={done} />
      </div>
      <button type="button" onClick={done} className="min-h-11 self-center px-4 text-muted underline">
        Später einrichten
      </button>
    </section>
  )
}
