import { lazy, Suspense, useEffect, useState } from 'react'
import { persistentStorage, type PersistStatus } from '../../platform'
import { Page } from '../../ui/Page'
import { CutBackfill } from '../wardrobe/CutBackfillCard'
import { ApiKeyForm } from './ApiKeyForm'
import { ModelSettings } from './ModelSettings'
import { NotWornSetting } from './NotWornSetting'
import { PlaceSettings } from './PlaceSettings'

// dev-only tools; the import disappears from the production build
const DevSeed = import.meta.env.DEV ? lazy(() => import('../../dev/DevSeed')) : undefined

const TEXT: Record<PersistStatus, { title: string; text: string }> = {
  persisted: {
    title: 'Dauerhaft gespeichert',
    text: 'Dein Schrank bleibt auf diesem Handy, auch wenn der Speicher knapp wird.',
  },
  'not-persisted': {
    title: 'Noch nicht dauerhaft gespeichert',
    text: 'Bei sehr wenig Speicher könnte Chrome deine Daten löschen. Installiere Claudia als App (Menü ⋮ → „App installieren“), dann klappt es meist von selbst. Sichere deinen Schrank trotzdem ab und zu.',
  },
  unsupported: {
    title: 'Dauerhafter Speicher nicht verfügbar',
    text: 'Dein Browser kann das nicht. Sichere deinen Schrank deshalb ab und zu.',
  },
}

export function SettingsPage() {
  const [status, setStatus] = useState<PersistStatus>()

  useEffect(() => {
    void persistentStorage.status().then(setStatus)
  }, [])

  return (
    <Page title="Einstellungen" back="/mehr">
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <ApiKeyForm />
      </section>
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-1 text-sm font-medium text-muted">Orte fürs Wetter</h2>
        <p className="mb-2 text-sm text-muted">Auf „Heute“ tippst du an, wo du hinwillst. Einen anderen Ort kannst du dort für einen Tag wählen.</p>
        <PlaceSettings />
      </section>
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-3 text-sm font-medium text-muted">KI-Modelle</h2>
        <ModelSettings />
      </section>
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-1 text-sm font-medium text-muted">Lange nicht getragen</h2>
        <NotWornSetting />
      </section>
      <section className="mx-4 mb-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="mb-1 text-sm font-medium text-muted">Schnitte nachtragen</h2>
        <CutBackfill />
      </section>
      <section className="mx-4 rounded-card bg-surface p-4 shadow-soft">
        <h2 className="text-sm font-medium text-muted">Speicher</h2>
        {status && (
          <>
            <p className="mt-1 flex items-center gap-2 font-medium">
              <span
                className={`size-2.5 rounded-full ${status === 'persisted' ? 'bg-emerald-500' : 'bg-amber-500'}`}
                aria-hidden="true"
              />
              {TEXT[status].title}
            </p>
            <p className="mt-1 text-sm text-muted">{TEXT[status].text}</p>
            {status === 'not-persisted' && (
              <button
                type="button"
                onClick={() => void persistentStorage.request().then(setStatus)}
                className="mt-3 min-h-11 rounded-full border border-border px-5 font-medium active:bg-surface-2"
              >
                Erneut versuchen
              </button>
            )}
          </>
        )}
      </section>
      {DevSeed && (
        <Suspense>
          <DevSeed />
        </Suspense>
      )}
    </Page>
  )
}
