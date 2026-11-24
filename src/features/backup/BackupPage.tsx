import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function BackupPage() {
  return (
    <Page title="Sichern" back="/mehr">
      <EmptyState
        title="Deine Daten sichern"
        text="Bald kannst du hier deinen ganzen Schrank als Datei sichern und wiederherstellen."
      />
    </Page>
  )
}
