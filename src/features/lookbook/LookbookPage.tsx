import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function LookbookPage() {
  return (
    <Page title="Lookbook" back="/mehr">
      <EmptyState
        title="Noch keine Lieblings-Outfits"
        text="Wenn dir ein Vorschlag gefällt, speichere ihn – er landet dann hier."
        action={{ label: 'Zu den Vorschlägen', to: '/' }}
      />
    </Page>
  )
}
