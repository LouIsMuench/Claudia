import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function TodayPage() {
  return (
    <Page title="Heute">
      <EmptyState
        title="Noch keine Vorschläge"
        text="Sobald ein paar Teile in deinem Schrank sind, stelle ich dir hier jeden Tag passende Outfits zusammen."
        action={{ label: 'Zum Schrank', to: '/schrank' }}
      />
    </Page>
  )
}
