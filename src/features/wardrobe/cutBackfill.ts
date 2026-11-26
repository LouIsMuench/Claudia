// "Schnitte nachtragen": pieces recognised before the cut description existed get one, one at a time.
import type { ClaudiaDB } from '../../db/db'
import { imagesRepo } from '../../db/repositories'
import type { Item } from '../../types/domain'

/** Active pieces that still have no cut description. */
export const piecesWithoutCut = (items: readonly Item[]) => items.filter((i) => i.status === 'active' && !i.cut)

/**
 * Asks `describe` for each piece without a cut and stores the answer. A cut she typed in meanwhile is never
 * overwritten. Stops before the next piece once `signal` is aborted; errors (no key, offline) stop it and are thrown.
 */
export async function fillCuts(
  db: ClaudiaDB,
  describe: (cutout: Blob) => Promise<string | undefined>,
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal,
): Promise<number> {
  const todo = piecesWithoutCut(await db.items.toArray())
  let filled = 0
  for (const [n, piece] of todo.entries()) {
    if (signal.aborted) break
    onProgress(n, todo.length)
    const cutout = await imagesRepo(db).get(piece.photoCutoutId)
    const cut = cutout && (await describe(cutout))
    if (cut && !(await db.items.get(piece.id))?.cut) {
      await db.items.update(piece.id, { cut })
      filled++
    }
  }
  onProgress(todo.length, todo.length)
  return filled
}
