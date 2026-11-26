import { useEffect, useRef } from 'react'
import { CATEGORY_LABELS } from '../../lib/labels'
import type { Item } from '../../types/domain'
import { Cutout } from '../../ui/Cutout'
import { MaterialIcon } from '../../ui/MaterialIcon'

/**
 * One swipeable row (native CSS scroll-snap: smooth on the phone without JS animation).
 * `index` is the centred item; programmatic changes (shuffle) scroll there.
 */
export function Carousel({
  label,
  items,
  index,
  onIndex,
  locked,
  onLock,
  className = 'h-[22dvh]',
}: {
  label: string
  items: Item[]
  index: number
  onIndex: (i: number) => void
  locked: boolean
  onLock: () => void
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  // while we scroll programmatically (shuffle), intermediate positions must not feed back into `index`
  const auto = useRef(false)

  const slideWidth = () => (ref.current?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const target = index * slideWidth()
    if (Math.abs(el.scrollLeft - target) <= 2) return
    auto.current = true
    el.scrollTo({ left: target, behavior: 'smooth' })
  }, [index])

  return (
    <div className="relative">
      <div
        ref={ref}
        onScrollEnd={(e) => {
          if (!auto.current) return
          // a newer shuffle may have interrupted the smooth scroll: finish it, then hand control back
          const el = e.currentTarget
          const target = index * slideWidth()
          if (Math.abs(el.scrollLeft - target) > 2) el.scrollTo({ left: target, behavior: 'smooth' })
          else auto.current = false
        }}
        onScroll={(e) => {
          if (auto.current) return
          const i = Math.round(e.currentTarget.scrollLeft / slideWidth())
          if (i !== index && i >= 0 && i < items.length) onIndex(i)
        }}
        aria-label={label}
        className={`flex snap-x snap-mandatory px-[calc(50%-min(32vw,10rem))] [scrollbar-width:none] ${locked ? 'overflow-hidden' : 'overflow-x-auto'} ${className}`}
      >
        {items.map((item, i) => (
          <div key={item.id} className="h-full w-[min(64vw,20rem)] shrink-0 snap-center px-1.5">
            <Cutout
              imageId={item.thumbnailId}
              alt={CATEGORY_LABELS[item.category]}
              className={`size-full transition-opacity ${i === index ? 'opacity-100' : 'opacity-45'} ${locked && i === index ? 'ring-2 ring-accent' : ''}`}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onLock}
        aria-pressed={locked}
        aria-label={`${label} ${locked ? 'loslassen' : 'festhalten'}`}
        className={`absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-lg shadow-soft ${locked ? 'bg-accent text-on-accent' : 'bg-surface'}`}
      >
        <MaterialIcon name={locked ? 'lock' : 'lock_open_right'} className="size-5" />
      </button>
    </div>
  )
}
