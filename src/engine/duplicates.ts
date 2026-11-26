import { hexToLab } from '../lib/colors'
import type { Item } from '../types/domain'
import { DUPLICATE } from './weights'

const mainLab = (i: Item) => (i.colors[0] ? hexToLab(i.colors[0].hex) : undefined)

/** Active pieces that are almost the same as `piece`: same category, same pattern, main colour within DUPLICATE.maxDeltaE. */
export function nearDuplicates(piece: Item, items: Item[]): Item[] {
  const lab = mainLab(piece)
  if (!lab) return []
  return items.filter((i) => {
    const other = i.status === 'active' && i.id !== piece.id && i.category === piece.category && i.pattern === piece.pattern && mainLab(i)
    return !!other && Math.hypot(other[0] - lab[0], other[1] - lab[1], other[2] - lab[2]) <= DUPLICATE.maxDeltaE
  })
}
