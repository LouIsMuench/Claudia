// Looks she swiped away (setting-free: straight from the feedback table), so she can take a "no" back.
import type { ClaudiaDB } from '../../db/db'
import type { Feedback, Id } from '../../types/domain'

export interface DislikedLook {
  /** sorted item ids, the identity of the look */
  key: string
  itemIds: Id[]
  /** latest "no" for this look */
  lastAt: number
  feedbackIds: Id[]
}

const lookKey = (ids: Id[]) => ids.toSorted().join('|')

/**
 * One entry per look whose latest verdict is "dislike", newest first. A later like or "Ziehe ich an" for the
 * same pieces means she changed her mind already, so the look is not listed.
 */
export function dislikedLooks(feedback: Feedback[]): DislikedLook[] {
  const byLook = new Map<string, Feedback[]>()
  for (const f of feedback) byLook.set(lookKey(f.itemIds), [...(byLook.get(lookKey(f.itemIds)) ?? []), f])
  const out: DislikedLook[] = []
  for (const [key, rows] of byLook) {
    const latest = rows.reduce((a, b) => (b.createdAt > a.createdAt ? b : a))
    if (latest.verdict !== 'dislike') continue
    const dislikes = rows.filter((r) => r.verdict === 'dislike')
    out.push({ key, itemIds: latest.itemIds, lastAt: latest.createdAt, feedbackIds: dislikes.map((r) => r.id) })
  }
  return out.sort((a, b) => b.lastAt - a.lastAt)
}

/** "Doch okay": the no's are forgotten, the learned taste goes back to neutral for this look. */
export const forgetDislike = (db: ClaudiaDB, look: DislikedLook) => db.feedback.bulkDelete(look.feedbackIds)

/** "Gefällt mir doch": the no's become likes (same time, so the learning replay stays in order). */
export const turnIntoLike = (db: ClaudiaDB, look: DislikedLook) =>
  db.transaction('rw', db.feedback, () => Promise.all(look.feedbackIds.map((id) => db.feedback.update(id, { verdict: 'like' }))))
