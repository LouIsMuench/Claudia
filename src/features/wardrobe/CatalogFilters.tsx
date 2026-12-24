import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { COLOR_FAMILIES, COLOR_FAMILY_LABELS, COLOR_FAMILY_SWATCH } from '../../lib/colors'
import { CATEGORY_LABELS, SEASON_LABELS, SLOT_LABELS, STYLE_LABELS } from '../../lib/labels'
import { BottomBar } from '../../ui/BottomBar'
import { Chip } from '../../ui/Chip'
import { SEASONS, SLOTS, STYLES, type Item } from '../../types/domain'
import { activeFilterCount, type CatalogFilter } from './filter'
import { MaterialIcon } from '../../ui/MaterialIcon'

const toggle = <T,>(list: T[] | undefined, v: T) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v])

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-muted">{label}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export function CatalogFilters({ items, value, onChange }: { items: Item[]; value: CatalogFilter; onChange: (f: CatalogFilter) => void }) {
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const [open, setOpen] = useState(false)
  const slots = SLOTS.filter((s) => items.some((i) => i.slot === s))
  const categories = value.slot ? [...new Set(items.filter((i) => i.slot === value.slot).map((i) => i.category))] : []
  const set = (patch: Partial<CatalogFilter>) => onChange({ ...value, ...patch })
  const count = activeFilterCount(value)

  // fixed above the bottom navigation: the rows sit where the thumb is; the filter panel opens upwards
  return (
    <BottomBar>
      {open && (
        <div className="mx-4 mb-2 max-h-[55dvh] space-y-4 overflow-y-auto rounded-card bg-surface p-4 shadow-soft">
          <Group label="Schnell">
            <Chip selected={!!value.notWorn} onClick={() => set({ notWorn: !value.notWorn || undefined })}>
              Lange nicht getragen
            </Chip>
            <Chip selected={!!value.favorites} onClick={() => set({ favorites: !value.favorites || undefined })}>
              <MaterialIcon name="favorite_filled" className="size-4" /> Lieblingsteile
            </Chip>
            <Chip selected={value.status === 'archived'} onClick={() => set({ status: value.status === 'archived' ? undefined : 'archived' })}>
              Archiv
            </Chip>
            <Chip selected={value.status === 'sortOut'} onClick={() => set({ status: value.status === 'sortOut' ? undefined : 'sortOut' })}>
              Aussortiert
            </Chip>
          </Group>
          <Group label="Anlass">
            {occasions?.map((o) => (
              <Chip key={o.id} selected={!!value.occasions?.includes(o.id)} onClick={() => set({ occasions: toggle(value.occasions, o.id) })}>
                {o.label}
              </Chip>
            ))}
          </Group>
          <Group label="Farbe">
            {COLOR_FAMILIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={!!value.colors?.includes(c)}
                aria-label={COLOR_FAMILY_LABELS[c]}
                title={COLOR_FAMILY_LABELS[c]}
                onClick={() => set({ colors: toggle(value.colors, c) })}
                className={`size-11 rounded-full border-2 ${value.colors?.includes(c) ? 'border-accent' : 'border-border'}`}
                style={{ background: COLOR_FAMILY_SWATCH[c] }}
              />
            ))}
          </Group>
          <Group label="Jahreszeit">
            {SEASONS.map((s) => (
              <Chip key={s} selected={!!value.seasons?.includes(s)} onClick={() => set({ seasons: toggle(value.seasons, s) })}>
                {SEASON_LABELS[s]}
              </Chip>
            ))}
          </Group>
          <Group label="Stil">
            {STYLES.map((s) => (
              <Chip key={s} selected={!!value.styles?.includes(s)} onClick={() => set({ styles: toggle(value.styles, s) })}>
                {STYLE_LABELS[s]}
              </Chip>
            ))}
          </Group>
          {count > 0 && (
            <button type="button" onClick={() => onChange({ slot: value.slot, category: value.category })} className="min-h-11 text-accent underline">
              Filter zurücksetzen
            </button>
          )}
        </div>
      )}
      {categories.length > 1 && (
        <div className="mb-1 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {categories.map((c) => (
            <Chip key={c} selected={value.category === c} onClick={() => set({ category: value.category === c ? undefined : c })}>
              {CATEGORY_LABELS[c]}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium ${count ? 'border-accent text-accent' : 'border-border text-muted'}`}
        >
          Filter{count ? ` (${count})` : ''}
        </button>
        <Chip selected={!value.slot} onClick={() => set({ slot: undefined, category: undefined })}>
          Alle
        </Chip>
        {slots.map((s) => (
          <Chip key={s} selected={value.slot === s} onClick={() => set({ slot: value.slot === s ? undefined : s, category: undefined })}>
            {SLOT_LABELS[s]}
          </Chip>
        ))}
      </div>
    </BottomBar>
  )
}
