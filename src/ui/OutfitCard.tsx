import type { ReactNode } from 'react'
import { CATEGORY_LABELS } from '../lib/labels'
import type { Item } from '../types/domain'
import { useImageUrl } from './useImageUrl'

export interface CardPieces {
  top?: Item
  bottom?: Item
  onepiece?: Item
  shoes?: Item
  /** worn open over the top or dress; shown next to it */
  layer?: Item
  /** a narrow strip between top and bottom */
  belt?: Item
}

function Piece({ item, className }: { item: Item; className: string }) {
  // thumbnails (400 px) keep swiping light; the full cutout is only needed on the detail page
  const url = useImageUrl(item.thumbnailId)
  return (
    <div className={`flex min-h-0 items-center justify-center ${className}`}>
      {url && (
        <img
          src={url}
          alt={CATEGORY_LABELS[item.category]}
          draggable={false}
          className="max-h-full max-w-full object-contain drop-shadow-[0_8px_14px_rgb(43_35_32/0.18)]"
        />
      )}
    </div>
  )
}

/** Outfit assembled from cutouts: top, belt, bottom, shoes (or dress, shoes) stacked like on a person; a layer sits beside the top or dress. */
export function OutfitCard({
  pieces,
  missing = 0,
  className = '',
  children,
}: {
  pieces: CardPieces
  missing?: number
  className?: string
  /** shown below the pieces, e.g. Claudia's reason */
  children?: ReactNode
}) {
  const { top, bottom, onepiece, shoes, layer, belt } = pieces
  const upper = onepiece ?? top
  return (
    <div className={`flex flex-col gap-1 overflow-hidden rounded-card bg-surface-2 p-[6%] ${className}`}>
      {upper && (
        <div className="flex min-h-0 flex-[3] gap-1">
          <Piece item={upper} className="min-w-0 flex-1" />
          {layer && <Piece item={layer} className="min-w-0 flex-1" />}
        </div>
      )}
      {!onepiece && bottom && belt && <Piece item={belt} className="flex-[0.6]" />}
      {!onepiece && bottom && <Piece item={bottom} className="flex-[3]" />}
      {shoes && <Piece item={shoes} className="flex-[1.3]" />}
      {missing > 0 && <p className="text-center text-xs text-muted">{missing === 1 ? 'Ein Teil' : `${missing} Teile`} nicht mehr im Schrank</p>}
      {children}
    </div>
  )
}
