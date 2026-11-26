import { CATEGORY_LABELS } from '../../lib/labels'
import type { Id, Item } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'

/** Compact row "Darüber": no layer or one of the open pieces; 🔒 keeps the choice when mixing. */
export function LayerRow({
  items,
  value,
  onChange,
  locked,
  onLock,
}: {
  items: Item[]
  value: Id | null
  onChange: (id: Id | null) => void
  locked: boolean
  onLock: () => void
}) {
  const ring = (selected: boolean) => (selected ? `ring-2 ${locked ? 'ring-accent' : 'ring-text/40'}` : 'opacity-60')
  return (
    <div className="flex items-center gap-2 px-4">
      <span className="shrink-0 text-sm font-medium text-muted">Darüber</span>
      <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 [scrollbar-width:none]" role="radiogroup" aria-label="Darüber">
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          onClick={() => onChange(null)}
          className={`grid size-14 shrink-0 place-items-center rounded-2xl bg-surface-2 text-xs font-medium ${ring(value === null)}`}
        >
          Ohne
        </button>
        {items.map((i) => (
          <button
            key={i.id}
            type="button"
            role="radio"
            aria-checked={value === i.id}
            aria-label={CATEGORY_LABELS[i.category]}
            onClick={() => onChange(i.id)}
            className={`size-14 shrink-0 overflow-hidden rounded-2xl ${ring(value === i.id)}`}
          >
            <Cutout imageId={i.thumbnailId} alt="" className="size-full" />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onLock}
        aria-pressed={locked}
        aria-label={`Darüber ${locked ? 'loslassen' : 'festhalten'}`}
        className={`grid size-11 shrink-0 place-items-center rounded-full text-lg shadow-soft ${locked ? 'bg-accent text-on-accent' : 'bg-surface'}`}
      >
        {locked ? '🔒' : '🔓'}
      </button>
    </div>
  )
}
