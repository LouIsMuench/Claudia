import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function ChatPage() {
  return (
    <Page title="Claudia">
      <EmptyState
        title="Frag mich alles rund um deine Outfits"
        text="Zum Beispiel: „Was ziehe ich heute zum Abendessen an?“ Das klappt, sobald dein Schrank gefüllt ist."
        action={{ label: 'Zum Schrank', to: '/schrank' }}
      />
    </Page>
  )
}
