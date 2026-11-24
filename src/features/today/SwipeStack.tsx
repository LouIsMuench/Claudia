import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { useEffect, useRef, type RefObject } from 'react'
import type { Suggestion } from '../../engine/recommend'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { OutfitCard } from '../../ui/OutfitCard'
import { suggestionKey } from './useStack'

export type Verdict = 'like' | 'dislike' | 'wearToday'
type Fly = (v: Verdict) => void

const DISTANCE = 110 // px the card must travel to count
const SPEED = 700 // px/s a flick must reach to count

function verdictOf({ offset: o, velocity: v }: PanInfo): Verdict | undefined {
  if ((o.y < -DISTANCE || v.y < -SPEED) && Math.abs(o.y) > Math.abs(o.x)) return 'wearToday'
  if (o.x > DISTANCE || v.x > SPEED) return 'like'
  if (o.x < -DISTANCE || v.x < -SPEED) return 'dislike'
  return undefined
}

function Stamp({ text, className, opacity }: { text: string; className: string; opacity: ReturnType<typeof useTransform<number, number>> }) {
  return (
    <motion.span
      style={{ opacity }}
      className={`pointer-events-none absolute rounded-xl border-[3px] bg-surface/80 px-3 py-1 text-lg font-bold tracking-wide uppercase ${className}`}
    >
      {text}
    </motion.span>
  )
}

function TopCard({ suggestion, onDone, flyRef }: { suggestion: Suggestion; onDone: (v: Verdict) => void; flyRef: RefObject<Fly | null> }) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-250, 250], [-14, 14])
  const like = useTransform(x, [30, DISTANCE], [0, 1])
  const nope = useTransform(x, [-DISTANCE, -30], [1, 0])
  const wear = useTransform(y, [-DISTANCE, -30], [1, 0])
  const gone = useRef(false)

  useEffect(() => {
    const fly: Fly = (v) => {
      if (gone.current) return
      gone.current = true
      const w = window.innerWidth * 1.3
      const opts = { duration: 0.25, ease: 'easeIn' } as const
      const moves =
        v === 'wearToday' ? [animate(y, -window.innerHeight, opts)] : [animate(x, v === 'like' ? w : -w, opts), animate(y, y.get() + 40, opts)]
      void Promise.all(moves).then(() => onDone(v))
    }
    flyRef.current = fly
    return () => {
      flyRef.current = null
    }
  }, [flyRef, onDone, x, y])

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    const v = verdictOf(info)
    if (v) return flyRef.current?.(v)
    animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 })
    animate(y, 0, { type: 'spring', stiffness: 500, damping: 30 })
  }

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragEnd={onDragEnd}
      style={{ x, y, rotate, touchAction: 'none' }}
      className="absolute inset-0 cursor-grab will-change-transform active:cursor-grabbing"
    >
      <OutfitCard pieces={suggestion.pieces} className="size-full shadow-soft">
        <p className="mt-1 flex shrink-0 items-center gap-2 rounded-2xl bg-surface/90 px-3 py-2 text-sm">
          <ClaudiaAvatar className="size-7 shrink-0" />
          {suggestion.reason}
        </p>
      </OutfitCard>
      <Stamp text="Gefällt mir" opacity={like} className="top-5 left-5 -rotate-12 border-emerald-600 text-emerald-700" />
      <Stamp text="Nein" opacity={nope} className="top-5 right-5 rotate-12 border-rose-600 text-rose-700" />
      <Stamp text="Ziehe ich an" opacity={wear} className="top-1/3 left-1/2 -translate-x-1/2 border-accent text-accent" />
    </motion.div>
  )
}

const BUTTONS: { v: Verdict; label: string; icon: string; className: string }[] = [
  { v: 'dislike', label: 'Nein', icon: '✕', className: 'text-rose-600' },
  { v: 'wearToday', label: 'Ziehe ich heute an', icon: '↑', className: 'text-accent' },
  { v: 'like', label: 'Gefällt mir', icon: '♥', className: 'text-emerald-600' },
]

/** Claudia's suggestions: right = like, left = no, up = "wearing it today". Buttons do the same without swiping. */
export function SwipeStack({
  suggestions,
  onSwipe,
  onSave,
  onTryOn,
}: {
  suggestions: Suggestion[]
  onSwipe: (s: Suggestion, v: Verdict) => void
  onSave: (s: Suggestion) => void
  onTryOn: (s: Suggestion) => void
}) {
  const flyRef = useRef<Fly | null>(null)
  const [top, next] = suggestions
  if (!top) return null
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative mx-4 min-h-0 flex-1">
        {next && (
          <div className="absolute inset-0 scale-[0.95] opacity-70">
            <OutfitCard pieces={next.pieces} className="size-full" />
          </div>
        )}
        <TopCard key={suggestionKey(top)} suggestion={top} flyRef={flyRef} onDone={(v) => onSwipe(top, v)} />
      </div>
      <div className="flex shrink-0 items-center justify-center gap-4 py-3">
        {BUTTONS.map((b) => (
          <button
            key={b.v}
            type="button"
            aria-label={b.label}
            onClick={() => flyRef.current?.(b.v)}
            className={`grid size-14 place-items-center rounded-full bg-surface text-2xl shadow-soft active:scale-95 ${b.className}`}
          >
            {b.icon}
          </button>
        ))}
        <button
          type="button"
          aria-label="Im Lookbook speichern"
          onClick={() => onSave(top)}
          className="grid size-11 place-items-center rounded-full bg-surface text-lg text-muted shadow-soft active:scale-95"
        >
          ☆
        </button>
        <button
          type="button"
          aria-label="Anprobieren"
          onClick={() => onTryOn(top)}
          className="grid size-11 place-items-center rounded-full bg-surface text-lg shadow-soft active:scale-95"
        >
          👗
        </button>
      </div>
    </div>
  )
}
