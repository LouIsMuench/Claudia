import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from './Icon'

/** `back`: parent screen, used when there is no in-app history (e.g. opened directly); otherwise back keeps filters. */
export function Page({ title, back, children }: { title: string; back?: string; children: ReactNode }) {
  const navigate = useNavigate()
  return (
    <section className="mx-auto w-full max-w-xl">
      <header className="flex min-h-16 items-center gap-1 px-4 pt-[env(safe-area-inset-top)]">
        {back && (
          <button
            type="button"
            onClick={() => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate(back))}
            className="-ml-2 grid size-11 place-items-center rounded-full active:bg-surface-2"
            aria-label="Zurück"
          >
            <Icon name="back" />
          </button>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      </header>
      {children}
    </section>
  )
}
