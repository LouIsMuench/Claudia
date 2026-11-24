/** Claudia's small recognisable mark: a hanger with a sparkle. Same motif as the app icon. */
export function ClaudiaAvatar({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Claudia">
      <circle cx="24" cy="24" r="24" fill="var(--c-accent)" />
      <path
        d="M21 17a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.2-1.5 2.2v.4m0 0 11.6 8.1c.8.6.4 1.7-.6 1.7H13c-1 0-1.4-1.1-.6-1.7L24 22.2z"
        fill="none"
        stroke="var(--c-on-accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M34 10l.9 2.1L37 13l-2.1.9L34 16l-.9-2.1L31 13l2.1-.9z" fill="var(--c-on-accent)" />
    </svg>
  )
}
