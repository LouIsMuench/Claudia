import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function CombinePage() {
  return (
    <Page title="Kombinieren">
      <EmptyState
        title="Hier stellst du selbst zusammen"
        text="Dafür brauchst du ein paar Oberteile, Hosen und Schuhe in deinem Schrank."
        action={{ label: 'Zum Schrank', to: '/schrank' }}
      />
    </Page>
  )
}
