import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import {
  CATEGORY_LABELS,
  FORMALITY_LABELS,
  PATTERN_LABELS,
  SEASON_LABELS,
  STYLE_LABELS,
  WARMTH_LABELS,
} from '../../lib/labels'
import { Chip } from '../../ui/Chip'
import { CUT_MAX } from '../../pipeline/classification'
import { CATEGORIES, CATEGORY_SLOT, PATTERNS, SEASONS, STYLES, type ItemTags, type Level } from '../../types/domain'

const LEVELS: Level[] = [1, 2, 3, 4, 5]
const field_ = 'mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-base text-text'
/** care and fit notes she writes herself; long enough for a sentence, short enough to stay a note */
export const NOTES_MAX = 120

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-muted">{label}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

/** Every tag as tappable chips. Used by the review screen and the item detail; reports only the changed fields. */
export function TagEditor({ value, onChange }: { value: ItemTags; onChange: (patch: Partial<ItemTags>) => void }) {
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const [allCategories, setAllCategories] = useState(false)
  const set = onChange

  return (
    <div className="space-y-5">
      <Row label="Was ist es?">
        {(allCategories ? CATEGORIES : [value.category]).map((c) => (
          <Chip
            key={c}
            selected={c === value.category}
            onClick={() => {
              set({ category: c, slot: CATEGORY_SLOT[c] })
              setAllCategories(!allCategories)
            }}
          >
            {CATEGORY_LABELS[c]}
          </Chip>
        ))}
        {!allCategories && (
          <Chip selected={false} onClick={() => setAllCategories(true)}>
            Ändern …
          </Chip>
        )}
      </Row>

      <Row label="Farben (Hauptfarbe zuerst)">
        {value.colors.map((c, i) => (
          <button
            key={`${c.hex}-${i}`}
            type="button"
            onClick={() => set({ colors: value.colors.filter((_, j) => j !== i) })}
            className="flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface pr-3 pl-1.5 text-sm"
            aria-label={`${c.name} entfernen`}
          >
            <span className="size-8 rounded-full border border-border" style={{ background: c.hex }} />
            {c.name}
            <span aria-hidden="true" className="text-muted">
              ×
            </span>
          </button>
        ))}
        <label className="flex min-h-11 cursor-pointer items-center rounded-full border border-dashed border-border px-4 text-sm text-muted">
          + Farbe
          <input
            type="color"
            className="sr-only"
            onChange={(e) => set({ colors: [...value.colors, { hex: e.target.value, name: 'eigene Farbe', share: 0 }] })}
          />
        </label>
      </Row>

      <Row label="Muster">
        {PATTERNS.map((p) => (
          <Chip key={p} selected={p === value.pattern} onClick={() => set({ pattern: p })}>
            {PATTERN_LABELS[p]}
          </Chip>
        ))}
      </Row>

      <Row label="Anlässe">
        {occasions?.map((o) => (
          <Chip key={o.id} selected={value.occasions.includes(o.id)} onClick={() => set({ occasions: toggle(value.occasions, o.id) })}>
            {o.label}
          </Chip>
        ))}
      </Row>

      <Row label="Jahreszeiten">
        {SEASONS.map((s) => (
          <Chip key={s} selected={value.seasons.includes(s)} onClick={() => set({ seasons: toggle(value.seasons, s) })}>
            {SEASON_LABELS[s]}
          </Chip>
        ))}
      </Row>

      <Row label="Stil">
        {STYLES.map((s) => (
          <Chip key={s} selected={value.styles.includes(s)} onClick={() => set({ styles: toggle(value.styles, s) })}>
            {STYLE_LABELS[s]}
          </Chip>
        ))}
      </Row>

      <Row label="Wie warm?">
        {LEVELS.map((l) => (
          <Chip key={l} selected={l === value.warmth} onClick={() => set({ warmth: l })}>
            {WARMTH_LABELS[l - 1]}
          </Chip>
        ))}
      </Row>

      <Row label="Wie schick?">
        {LEVELS.map((l) => (
          <Chip key={l} selected={l === value.formality} onClick={() => set({ formality: l })}>
            {FORMALITY_LABELS[l - 1]}
          </Chip>
        ))}
      </Row>

      <Row label="Bei Regen">
        <Chip selected={!value.weatherSensitive} onClick={() => set({ weatherSensitive: false })}>
          Kein Problem
        </Chip>
        <Chip selected={!!value.weatherSensitive} onClick={() => set({ weatherSensitive: true })}>
          Lieber nicht
        </Chip>
      </Row>

      {value.slot === 'bottom' && (
        <Row label="Mit Gürtel tragbar">
          <Chip selected={!!value.beltLoops} onClick={() => set({ beltLoops: true })}>
            Ja
          </Chip>
          <Chip selected={!value.beltLoops} onClick={() => set({ beltLoops: false })}>
            Nein
          </Chip>
        </Row>
      )}

      <label className="block text-sm font-medium text-muted">
        Schnitt
        <input
          defaultValue={value.cut ?? ''}
          maxLength={CUT_MAX}
          placeholder="z. B. tailliert, hüftlang, Puffärmel"
          onBlur={(e) => e.target.value.trim() !== (value.cut ?? '') && set({ cut: e.target.value.trim() || undefined })}
          className={field_}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        {(['material', 'brand'] as const).map((field) => (
          <label key={field} className="text-sm font-medium text-muted">
            {field === 'material' ? 'Material' : 'Marke'}
            <input
              defaultValue={value[field] ?? ''}
              onBlur={(e) => e.target.value !== (value[field] ?? '') && set({ [field]: e.target.value.trim() || undefined })}
              className={field_}
            />
          </label>
        ))}
        <label className="text-sm font-medium text-muted">
          Preis in Euro
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            defaultValue={value.price ?? ''}
            placeholder="freiwillig"
            onBlur={(e) => {
              // only for "Mein Schrank in Zahlen": without a price an item simply has no cost per wear
              const price = Number(e.target.value)
              const next = e.target.value.trim() && Number.isFinite(price) && price >= 0 ? Math.round(price * 100) / 100 : undefined
              if (next !== value.price) set({ price: next })
            }}
            className={field_}
          />
        </label>
      </div>

      <label className="block text-sm font-medium text-muted">
        Notiz
        <input
          defaultValue={value.notes ?? ''}
          maxLength={NOTES_MAX}
          placeholder="z. B. nur Handwäsche, fällt klein aus"
          onBlur={(e) => e.target.value.trim() !== (value.notes ?? '') && set({ notes: e.target.value.trim() || undefined })}
          className={field_}
        />
      </label>
    </div>
  )
}
