import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../../db/db'
import { imagesRepo } from '../../db/repositories'
import { item } from '../../engine/testItems'
import { fillCuts } from './cutBackfill'

let db: ClaudiaDB
beforeEach(() => {
  db = openDb(`cut-${crypto.randomUUID()}`)
})
afterEach(() => db.delete())

async function add(id: string, over: Parameters<typeof item>[2] = {}) {
  const img = await imagesRepo(db).put(new Blob([new Uint8Array([1])]))
  await db.items.add(item(id, 'bluse', { photoCutoutId: img, ...over }))
}

test('fills only active pieces without a cut and reports progress', async () => {
  await add('a')
  await add('b', { cut: 'eigene Angabe' })
  await add('c', { status: 'archived' })
  const progress: string[] = []
  const filled = await fillCuts(db, async () => 'tailliert', (d, t) => progress.push(`${d}/${t}`), new AbortController().signal)
  expect(filled).toBe(1)
  expect((await db.items.get('a'))?.cut).toBe('tailliert')
  expect((await db.items.get('b'))?.cut).toBe('eigene Angabe')
  expect((await db.items.get('c'))?.cut).toBeUndefined()
  expect(progress).toEqual(['0/1', '1/1'])
})

test('a cut typed in meanwhile is kept, and an abort stops before the next piece', async () => {
  await add('a')
  await add('b')
  const stop = new AbortController()
  const filled = await fillCuts(
    db,
    async () => {
      await db.items.update('a', { cut: 'von Hand' })
      stop.abort()
      return 'vom Modell'
    },
    () => {},
    stop.signal,
  )
  expect(filled).toBe(0)
  expect((await db.items.get('a'))?.cut).toBe('von Hand')
  expect((await db.items.get('b'))?.cut).toBeUndefined()
})
