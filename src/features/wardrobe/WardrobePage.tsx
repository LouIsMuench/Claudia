import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { AddPhotos } from './AddPhotos'

export function WardrobePage() {
  const itemCount = useLiveQuery(() => db.items.count())
  const jobCount = useLiveQuery(() => db.jobs.where('status').noneOf(['saved']).count())

  return (
    <Page title="Schrank">
      <AddPhotos />
      {!!jobCount && <p className="mx-4 mt-3 text-sm text-muted">{jobCount} Fotos in Arbeit</p>}
      {itemCount === 0 && !jobCount && (
        <EmptyState
          title="Dein Schrank ist noch leer"
          text="Fotografiere dein erstes Teil – flach auf dem Boden oder am Bügel. Du kannst auch mehrere Fotos aus der Galerie wählen. Den Rest erledige ich."
        />
      )}
    </Page>
  )
}
