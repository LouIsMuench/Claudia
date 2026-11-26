import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { expect, test } from 'vitest'
import { openDb } from './db'

test('upgrade from version 1 keeps the data and adds empty trips and plans', async () => {
  const name = `upgrade-${crypto.randomUUID()}`
  const v1 = new Dexie(name)
  // literal copy of version 1, so this test keeps guarding the real upgrade path
  v1.version(1).stores({
    items: 'id, slot, category, status, createdAt, lastWornAt, *occasions',
    images: 'id',
    outfits: 'id, createdAt, source',
    wearLogs: 'id, date, *itemIds, outfitId',
    feedback: 'id, createdAt, *itemIds',
    jobs: 'id, status, createdAt',
    settings: 'key',
    chat: 'id, createdAt',
  })
  await v1.table('wearLogs').add({ id: 'w', date: '2026-11-24', itemIds: ['a'] })
  await v1.table('settings').add({ key: 'notWornDays', value: 45 })
  v1.close()

  const db = openDb(name)
  expect(await db.wearLogs.toArray()).toEqual([{ id: 'w', date: '2026-11-24', itemIds: ['a'] }])
  expect(await db.settings.get('notWornDays')).toEqual({ key: 'notWornDays', value: 45 })
  expect(await db.trips.count()).toBe(0)
  await db.plans.add({ id: 'p', createdAt: 1, date: '2026-12-01', items: {}, source: 'combine' })
  expect(await db.plans.where('date').equals('2026-12-01').count()).toBe(1)
  await db.delete()
})
