import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { useWeather } from './useWeather'
import { WeatherCard } from './WeatherCard'

export function TodayPage() {
  const weather = useWeather()
  return (
    <Page title="Heute">
      <WeatherCard weather={weather} />
      <EmptyState
        title="Noch keine Vorschläge"
        text="Sobald ein paar Teile in deinem Schrank sind, stelle ich dir hier jeden Tag passende Outfits zusammen."
        action={{ label: 'Zum Schrank', to: '/schrank' }}
      />
    </Page>
  )
}
