import { Link } from 'react-router'
import { Icon } from '../../ui/Icon'
import { Page } from '../../ui/Page'

const GROUPS = [
  {
    title: 'Deine Looks',
    entries: [
      { to: '/mehr/lookbook', label: 'Lookbook', hint: 'Deine gespeicherten Outfits' },
      { to: '/kalender', label: 'Kalender', hint: 'Was du getragen hast und was geplant ist' },
      { to: '/mehr/shop-check', label: 'Shop-Check', hint: 'Passt ein neues Teil zu deinem Schrank?' },
      { to: '/mehr/abgelehnt', label: 'Abgelehnte Looks', hint: 'Weggewischte Outfits – hier kannst du es dir anders überlegen' },
      { to: '/mehr/zahlen', label: 'Schrank in Zahlen', hint: 'Was du wirklich trägst – und was nur hängt' },
      { to: '/mehr/ausmisten', label: 'Ausmisten', hint: 'Teile durchgehen, die du lange nicht anhattest' },
    ],
  },
  {
    title: 'Über dich',
    entries: [
      { to: '/mehr/stil', label: 'Mein Stil', hint: 'Was du gern trägst und was nie' },
      { to: '/mehr/farbtyp', label: 'Mein Farbtyp', hint: 'Welche Farben dir besonders stehen' },
      { to: '/mehr/figur', label: 'Figur & Maße', hint: 'Damit Claudia dir passende Schnitte zeigt' },
      { to: '/mehr/avatar', label: 'Anprobe-Avatar', hint: 'Dein Foto für die Anprobe' },
      { to: '/mehr/claudia', label: 'Was Claudia sich merkt', hint: 'Deine Wünsche an ihre Vorschläge' },
    ],
  },
  {
    title: 'App',
    entries: [
      { to: '/mehr/einstellungen', label: 'Einstellungen', hint: 'API-Key, KI-Modelle, Speicher' },
      { to: '/mehr/backup', label: 'Sichern', hint: 'Schrank als Datei sichern und wiederherstellen' },
    ],
  },
]

export function MorePage() {
  return (
    <Page title="Mehr">
      {GROUPS.map((g) => (
        <section key={g.title} className="mb-6">
          <h2 className="mx-6 mb-2 text-sm font-medium text-muted">{g.title}</h2>
          <ul className="mx-4 overflow-hidden rounded-card bg-surface shadow-soft">
            {g.entries.map((e) => (
              <li key={e.to} className="border-b border-border last:border-b-0">
                <Link to={e.to} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-surface-2">
                  <span className="flex-1">
                    <span className="block font-medium">{e.label}</span>
                    <span className="block text-sm text-muted">{e.hint}</span>
                  </span>
                  <Icon name="chevron" className="size-5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}
