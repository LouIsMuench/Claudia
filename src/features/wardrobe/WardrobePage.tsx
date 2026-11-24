import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function WardrobePage() {
  return (
    <Page title="Schrank">
      <EmptyState
        title="Dein Schrank ist noch leer"
        text="Bald kannst du hier deine Kleidung fotografieren – flach auf dem Boden oder am Bügel. Den Rest erledige ich."
      />
    </Page>
  )
}
