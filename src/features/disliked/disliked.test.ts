import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../../db/db'
import type { Feedback } from '../../types/domain'
import { dislikedLooks, forgetDislike, turnIntoLike } from './disliked'

const f = (id: string, itemIds: string[], verdict: Feedback['verdict'], createdAt: number): Feedback => ({ id, itemIds, verdict, createdAt })

test('one entry per look whose latest verdict is no, newest first', () => {
  const looks = dislikedLooks([
    f('1', ['a', 'b'], 'dislike', 1),
    f('2', ['b', 'a'], 'dislike', 3),
    f('3', ['c', 'd'], 'dislike', 2),
    f('4', ['c', 'd'], 'like', 4), // changed her mind
    f('5', ['e'], 'like', 5),
  ])
  expect(looks.map((l) => [l.key, l.feedbackIds])).toEqual([['a|b', ['1', '2']]])
})

let db: ClaudiaDB
beforeEach(() => void (db = openDb(`dis-${crypto.randomUUID()}`)))
afterEach(() => db.delete())

test('forget deletes the no’s, like turns them into likes', async () => {
  await db.feedback.bulkAdd([f('1', ['a'], 'dislike', 1), f('2', ['a'], 'dislike', 2), f('3', ['b'], 'dislike', 3)])
  const [b, a] = dislikedLooks(await db.feedback.toArray())
  await forgetDislike(db, a!)
  expect((await db.feedback.toArray()).map((x) => x.id)).toEqual(['3'])
  await turnIntoLike(db, b!)
  expect((await db.feedback.get('3'))?.verdict).toBe('like')
  expect(dislikedLooks(await db.feedback.toArray())).toEqual([])
})
