import type { ReactNode } from 'react'

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap active:scale-[0.97] ${
        selected ? 'border-accent bg-accent-soft text-text' : 'border-border bg-surface text-muted'
      }`}
    >
      {children}
    </button>
  )
}
