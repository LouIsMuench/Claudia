import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from 'motion/react'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import type { Suggestion } from '../../engine/recommend'
import { tick } from '../../platform'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { OutfitCard } from '../../ui/OutfitCard'
import { PlanDayButton } from '../../ui/PlanDayButton'
import { useImageUrl } from '../../ui/useImageUrl'
import type { Id } from '../../types/domain'
import { suggestionKey } from './useStack'
import { MaterialIcon, type SymbolName } from '../../ui/MaterialIcon'

export type Verdict = 'like' | 'dislike' | 'wearToday'
type Fly = (v: Verdict, velocity?: { x: number; y: number }) => void

// No bounce; the card starts at the finger's speed. Generous rest limits: it is off-screen long before it settles.
const flyOut = (velocity: number) => ({ type: 'spring', bounce: 0, visualDuration: 0.3, velocity, restDelta: 50, restSpeed: 2000 }) as const
// A small bounce only on release, because a flick preceded it.
const snapBack = (velocity: number) => ({ type: 'spring', bounce: 0.15, visualDuration: 0.3, velocity }) as const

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

/** The outfit as a try-on image on her avatar if one was made already, else assembled from the cutouts. */
function SuggestionCard({ suggestion, tryOnImageId, className = '', children }: { suggestion: Suggestion; tryOnImageId?: Id; className?: string; children?: ReactNode }) {
  const url = useImageUrl(tryOnImageId)
  if (!url) return <OutfitCard pieces={suggestion.pieces} className={className}>{children}</OutfitCard>
  return (
    <div className={`flex flex-col gap-1 overflow-hidden rounded-card bg-surface-2 p-2 ${className}`}>
      <img src={url} alt="Du im Outfit" draggable={false} className="min-h-0 flex-1 rounded-2xl object-contain" />
      {children}
    </div>
  )
}

function TopCard({
  suggestion,
  tryOnImageId,
  onDone,
  flyRef,
}: {
  suggestion: Suggestion
  tryOnImageId?: Id
  onDone: (v: Verdict) => void
  flyRef: RefObject<Fly | null>
}) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-250, 250], [-14, 14])
  const like = useTransform(x, [30, DISTANCE], [0, 1])
  const nope = useTransform(x, [-DISTANCE, -30], [1, 0])
  const wear = useTransform(y, [-DISTANCE, -30], [1, 0])
  const gone = useRef(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const fly: Fly = (v, vel = { x: 0, y: 0 }) => {
      if (gone.current) return
      gone.current = true
      tick()
      if (reduce) return onDone(v)
      const w = window.innerWidth * 1.3
      const moves =
        v === 'wearToday'
          ? [animate(y, -window.innerHeight, flyOut(vel.y))]
          : [animate(x, v === 'like' ? w : -w, flyOut(vel.x)), animate(y, y.get() + 40, flyOut(vel.y))]
      void Promise.all(moves).then(() => onDone(v))
    }
    flyRef.current = fly
    return () => {
      flyRef.current = null
    }
  }, [flyRef, onDone, reduce, x, y])

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    const v = verdictOf(info)
    if (v) return flyRef.current?.(v, info.velocity)
    if (reduce) {
      x.set(0)
      y.set(0)
      return
    }
    animate(x, 0, snapBack(info.velocity.x))
    animate(y, 0, snapBack(info.velocity.y))
  }

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragEnd={onDragEnd}
      style={{ x, y, rotate, touchAction: 'none' }}
      className="absolute inset-0 cursor-grab will-change-transform active:cursor-grabbing"
    >
      <SuggestionCard suggestion={suggestion} tryOnImageId={tryOnImageId} className="size-full shadow-soft">
        <p className="mt-1 flex shrink-0 items-center gap-2 rounded-2xl bg-surface/90 px-3 py-2 text-sm">
          <ClaudiaAvatar className="size-7 shrink-0" />
          {suggestion.reason}
        </p>
      </SuggestionCard>
      <Stamp text="Gefällt mir" opacity={like} className="top-5 left-5 -rotate-12 border-emerald-600 text-emerald-700" />
      <Stamp text="Nein" opacity={nope} className="top-5 right-5 rotate-12 border-rose-600 text-rose-700" />
      <Stamp text="Ziehe ich an" opacity={wear} className="top-1/3 left-1/2 -translate-x-1/2 border-accent text-accent" />
    </motion.div>
  )
}

const BUTTONS: { v: Verdict; label: string; icon: SymbolName; className: string }[] = [
  { v: 'dislike', label: 'Nein', icon: 'close', className: 'text-rose-600' },
  { v: 'wearToday', label: 'Ziehe ich heute an', icon: 'arrow_upward', className: 'text-accent' },
  { v: 'like', label: 'Gefällt mir', icon: 'favorite_filled', className: 'text-emerald-600' },
]

/** Claudia's suggestions: right = like, left = no, up = "wearing it today". the three round buttons do the same without swiping. */
export function SwipeStack({
  suggestions,
  onSwipe,
  onSave,
  onPlan,
  onTryOn,
  tryOnImageOf,
}: {
  suggestions: Suggestion[]
  /** id of an existing try-on image of this outfit on her current avatar */
  tryOnImageOf: (s: Suggestion) => Id | undefined
  onSwipe: (s: Suggestion, v: Verdict) => void
  onSave: (s: Suggestion) => void
  onPlan: (s: Suggestion, date: string) => void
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
            <SuggestionCard suggestion={next} tryOnImageId={tryOnImageOf(next)} className="size-full" />
          </div>
        )}
        <TopCard key={suggestionKey(top)} suggestion={top} tryOnImageId={tryOnImageOf(top)} flyRef={flyRef} onDone={(v) => onSwipe(top, v)} />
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
            <MaterialIcon name={b.icon} className="size-7" />
          </button>
        ))}
        <button
          type="button"
          aria-label="Im Lookbook speichern"
          onClick={() => onSave(top)}
          className="grid size-11 place-items-center rounded-full bg-surface text-lg text-muted shadow-soft active:scale-95"
        >
          <MaterialIcon name="star" className="size-5" />
        </button>
        <PlanDayButton onPick={(d) => onPlan(top, d)} className="grid size-11 place-items-center rounded-full bg-surface text-muted shadow-soft active:scale-95">
          <MaterialIcon name="calendar_month" className="size-5" />
        </PlanDayButton>
        <button
          type="button"
          aria-label="Anprobieren"
          onClick={() => onTryOn(top)}
          className="grid size-11 place-items-center rounded-full bg-surface text-lg shadow-soft active:scale-95"
        >
          <MaterialIcon name="apparel" className="size-5" />
        </button>
      </div>
    </div>
  )
}
