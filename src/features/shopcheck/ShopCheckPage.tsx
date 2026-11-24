import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'

export function ShopCheckPage() {
  return (
    <Page title="Shop-Check" back="/mehr">
      <EmptyState
        title="Passt das zu meinem Schrank?"
        text="Bald kannst du im Laden ein Teil fotografieren, und ich sage dir, mit wie vielen deiner Sachen du es kombinieren kannst."
      />
    </Page>
  )
}
