import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { formatNumber } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import type { Item } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { colorShares, RECENT_DAYS, wardrobeStats, type ItemStat } from './stats'

const clock = () => Date.now()

function Pieces({ title, hint, pieces }: { title: string; hint: string; pieces: { item: Item; note?: string }[] }) {
  if (!pieces.length) return null
  return (
    <section className="mx-4 mb-5">
      <h2 className="font-medium">{title}</h2>
      <p className="mb-2 text-sm text-muted">{hint}</p>
      <ul className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
        {pieces.map(({ item, note }) => (
          <li key={item.id} className="w-24 shrink-0">
            <Link to={`/schrank/${item.id}`}>
              <Cutout imageId={item.thumbnailId} alt={CATEGORY_LABELS[item.category]} className="size-24" />
              <p className="mt-1 truncate text-xs">{CATEGORY_LABELS[item.category]}</p>
              {note && <p className="truncate text-xs text-muted">{note}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

const perWearNote = ({ perWear }: ItemStat) => (perWear === undefined ? 'noch nie getragen' : `${formatNumber(perWear)} € pro Tragen`)

/** "Mein Schrank in Zahlen": what she wears, what lies around, and what each piece costs per wear. */
export function StatsPage() {
  const items = useLiveQuery(() => db.items.toArray())
  const wearLogs = useLiveQuery(() => db.wearLogs.toArray())
  if (!items || !wearLogs) return null

  const s = wardrobeStats(items, wearLogs, clock())
  if (!s.active)
    return (
      <Page title="Schrank in Zahlen" back="/mehr">
        <EmptyState
          title="Noch nichts zu zählen"
          text="Sobald ein paar Teile im Schrank sind und du sie getragen hast, siehst du hier, was du wirklich anziehst."
          action={{ label: 'Zum Schrank', to: '/schrank' }}
        />
      </Page>
    )

  const colors = colorShares(items).slice(0, 8)
  const mostOwned = Math.max(...colors.map((c) => c.owned), 1)
  const share = Math.round((s.recentlyWorn / s.active) * 100)
  return (
    <Page title="Schrank in Zahlen" back="/mehr">
      <section className="mx-4 mb-5 rounded-card bg-surface p-4 shadow-soft">
        <p className="text-2xl font-semibold">{share} %</p>
        <p className="text-sm text-muted">
          deiner {s.active} Teile hast du in den letzten {RECENT_DAYS} Tagen getragen ({s.recentlyWorn} Stück).
        </p>
        {s.priced.count > 0 && (
          <p className="mt-3 border-t border-border pt-3 text-sm text-muted">
            Für {s.priced.count} {s.priced.count === 1 ? 'Teil' : 'Teile'} hast du einen Preis eingetragen, zusammen {formatNumber(s.priced.totalEuro)} €.
          </p>
        )}
      </section>

      <Pieces title="Trägst du am liebsten" hint="Deine meistgetragenen Teile." pieces={s.mostWorn.map((item) => ({ item, note: `${item.wearCount}× getragen` }))} />
      <Pieces title="Noch nie getragen" hint="Am längsten im Schrank zuerst. Vielleicht fehlt nur das passende Gegenstück." pieces={s.neverWorn.map((item) => ({ item }))} />
      {!!s.neverWorn.length && (
        <p className="mx-4 mb-5 text-sm text-muted">
          Du willst sie der Reihe nach durchgehen?{' '}
          <Link to="/mehr/ausmisten" className="text-accent underline">
            Ausmisten
          </Link>{' '}
          zeigt dir zu jedem Teil, wie viele Outfits es dir noch möglich macht.
        </p>
      )}
      {s.costliestPerWear.length > 0 && (
        <Pieces
          title="Teuer pro Tragen"
          hint="Preis geteilt durch die Male, die du es anhattest. Oft tragen macht jedes Teil günstiger."
          pieces={s.costliestPerWear.map((x) => ({ item: x.item, note: perWearNote(x) }))}
        />
      )}

      <section className="mx-4 mb-8">
        <h2 className="font-medium">Farben</h2>
        <p className="mb-2 text-sm text-muted">Was du besitzt (Balken) und wie oft du es trägst (Zahl).</p>
        <ul className="space-y-2">
          {colors.map((c) => (
            <li key={c.name} className="flex items-center gap-2 text-sm">
              <span className="size-5 shrink-0 rounded-full border border-border" style={{ background: c.hex }} />
              <span className="w-24 shrink-0 truncate text-muted">{c.name}</span>
              <span className="h-3 rounded-full bg-accent-soft" style={{ width: `${(c.owned / mostOwned) * 60}%` }} />
              <span className="shrink-0 text-muted">
                {c.owned}× im Schrank, {c.worn}× getragen
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  )
}
