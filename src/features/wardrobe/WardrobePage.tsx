import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { queue } from '../../pipeline/appQueue'
import { AddPhotos } from './AddPhotos'
import { JobProgress } from './JobProgress'

export function WardrobePage() {
  const itemCount = useLiveQuery(() => db.items.count())
  const jobCount = useLiveQuery(() => db.jobs.count())

  return (
    <Page title="Schrank">
      <AddPhotos />
      <JobProgress onRetry={(id) => void queue.retry(id)} />
      {itemCount === 0 && !jobCount && (
        <EmptyState
          title="Dein Schrank ist noch leer"
          text="Fotografiere dein erstes Teil – flach auf dem Boden oder am Bügel. Du kannst auch mehrere Fotos aus der Galerie wählen. Den Rest erledige ich."
        />
      )}
    </Page>
  )
}
