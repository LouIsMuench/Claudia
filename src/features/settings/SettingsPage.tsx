import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function SettingsPage() {
  return (
    <Page title="Einstellungen" back>
      <EmptyState title="Noch nichts einzustellen" text="Hier findest du bald Speicher, Standort und deine Anlässe." />
    </Page>
  )
}
