/** Neutral full-body silhouette shown for the placeholder avatar (the model gets a text description, not this drawing). */
export function PlaceholderFigure({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 160" className={className} fill="currentColor" aria-label="Neutrale Figur" role="img">
      <circle cx="30" cy="14" r="11" />
      <path d="M17 30h26l7 48h-8l-4-34v112h-9V96h-2v60h-9V44l-4 34h-8z" />
    </svg>
  )
}
