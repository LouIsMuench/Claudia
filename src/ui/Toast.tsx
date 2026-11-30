/** Short confirmation above the bottom navigation; empty text hides it. */
export function Toast({ text }: { text: string | undefined }) {
  return (
    <p
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] mx-auto w-fit rounded-full bg-text px-4 py-2 text-sm text-bg shadow-soft transition-[opacity,translate] duration-200 ${text ? 'opacity-100' : 'translate-y-3 opacity-0'}`}
    >
      {text}
    </p>
  )
}
