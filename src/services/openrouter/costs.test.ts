import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { addCost } from './costs'

let db: ClaudiaDB
beforeEach(() => {
  db = openDb(`test-${crypto.randomUUID()}`)
})
afterEach(() => db.delete())

test('adds costs within a month and starts over in a new month', async () => {
  await addCost(db, 0.001, new Date(2026, 10, 3).getTime())
  await addCost(db, 0.002, new Date(2026, 10, 30).getTime())
  expect(await settingsRepo(db).get('costs')).toEqual({ month: '2026-11', usd: 0.003 })
  await addCost(db, 0.005, new Date(2026, 11, 1).getTime())
  expect(await settingsRepo(db).get('costs')).toEqual({ month: '2026-12', usd: 0.005 })
})
