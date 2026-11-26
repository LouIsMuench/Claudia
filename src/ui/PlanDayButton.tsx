import { useRef, type ReactNode } from 'react'
import { localDay } from '../lib/format'

const clock = () => Date.now()

/** A button that opens the system date picker (today or later) and hands over the picked local day. */
export function PlanDayButton({
  onPick,
  className,
  children,
  label = 'Für einen Tag planen',
}: {
  onPick: (date: string) => void
  className: string
  children: ReactNode
  label?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button type="button" aria-label={label} onClick={() => input.current?.showPicker()} className={className}>
        {children}
      </button>
      <input
        ref={input}
        type="date"
        min={localDay(clock())}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          if (e.target.value) onPick(e.target.value)
          e.target.value = ''
        }}
      />
    </>
  )
}
