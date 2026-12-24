import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from './db'
import type { Item, ItemTags } from '../types/domain'
import { chatRepo, imagesRepo, itemsRepo, jobsRepo, outfitsRepo, plansRepo, settingsRepo, tripsRepo, wearRepo, type NewItem } from './repositories'

let db: ClaudiaDB

beforeEach(() => {
  db = openDb(`test-${crypto.randomUUID()}`)
})
afterEach(() => db.delete())

async function addShirt(): Promise<string> {
  const images = imagesRepo(db)
  const ids = await Promise.all([1, 2, 3].map((n) => images.put(new Blob([`img${n}`], { type: 'image/webp' }))))
  const item: NewItem = {
    photoOriginalId: ids[0]!,
    photoCutoutId: ids[1]!,
    thumbnailId: ids[2]!,
    slot: 'top',
    category: 'tshirt',
    colors: [{ hex: '#ffffff', name: 'weiß', share: 1 }],
    pattern: 'uni',
    styles: ['casual'],
    occasions: [],
    seasons: ['sommer'],
    warmth: 1,
    formality: 2,
    favorite: false,
    status: 'active',
    userEdited: false,
  }
  return itemsRepo(db).add(item, 1000)
}

test('schema v2 has every table from the data model', () => {
  expect(db.tables.map((t) => t.name).sort()).toEqual(
    ['chat', 'feedback', 'images', 'items', 'jobs', 'outfits', 'plans', 'settings', 'trips', 'wearLogs'],
  )
  expect(db.verno).toBe(2)
})

test('stores items and image blobs', async () => {
  const id = await addShirt()
  const item = await itemsRepo(db).get(id)
  expect(item).toMatchObject({ slot: 'top', wearCount: 0, createdAt: 1000, updatedAt: 1000 })
  expect(await (await imagesRepo(db).get(item!.thumbnailId))?.text()).toBe('img3')
  expect(await itemsRepo(db).active()).toHaveLength(1)
})

test('update bumps updatedAt, archived items are not active', async () => {
  const id = await addShirt()
  await itemsRepo(db).update(id, { status: 'archived' }, 2000)
  expect((await itemsRepo(db).get(id))?.updatedAt).toBe(2000)
  expect(await itemsRepo(db).active()).toHaveLength(0)
})

test('remove deletes the item and its images', async () => {
  const id = await addShirt()
  await itemsRepo(db).remove(id)
  expect(await db.items.count()).toBe(0)
  expect(await db.images.count()).toBe(0)
})

test('wear log updates wearCount and lastWornAt', async () => {
  const id = await addShirt()
  await wearRepo(db).log([id], '2026-11-24', 5000)
  await wearRepo(db).log([id], '2026-11-25', 6000)
  expect(await itemsRepo(db).get(id)).toMatchObject({ wearCount: 2, lastWornAt: 6000 })
  expect(await db.wearLogs.where('itemIds').equals(id).count()).toBe(2)
})

test('a worn day keeps a note and photos; removing a photo deletes its image', async () => {
  const id = await addShirt()
  const logId = (await wearRepo(db).log([id], '2026-11-24', 5000))!
  const wear = wearRepo(db)
  await wear.setNote(logId, '  Kino mit Lena  ')
  const photo = await wear.addPhoto(logId, new Blob(['p1'], { type: 'image/webp' }))
  await wear.addPhoto(logId, new Blob(['p2'], { type: 'image/webp' }))
  expect(await db.wearLogs.get(logId)).toMatchObject({ note: 'Kino mit Lena', photoIds: [photo, expect.any(String)] })
  await wear.removePhoto(logId, photo)
  expect((await db.wearLogs.get(logId))!.photoIds).toHaveLength(1)
  expect(await db.images.get(photo)).toBeUndefined()
  await wear.setNote(logId, ' ')
  expect((await db.wearLogs.get(logId))!.note).toBeUndefined()
})

test('plans for a day can be added, moved, listed by date range and removed', async () => {
  const plans = plansRepo(db)
  const id = await plans.add({ top: 'a' }, '2026-12-01', 'lookbook', 1, 'date')
  await plans.add({ top: 'b' }, '2026-12-05', 'combine', 2)
  await plans.move(id, '2026-12-03')
  expect((await plans.between('2026-12-01', '2026-12-03')).map((p) => [p.date, p.items.top, p.occasion])).toEqual([['2026-12-03', 'a', 'date']])
  await plans.remove(id)
  expect(await plans.between('2026-12-01', '2026-12-31')).toHaveLength(1)
})

test('saving a trip replaces its plans; deleting removes trip and plans, other plans stay', async () => {
  const trips = tripsRepo(db)
  const trip = { name: 'Lissabon', place: { name: 'Lissabon', lat: 38.7, lon: -9.1 }, start: '2026-12-10', end: '2026-12-11', outfitsPerDay: 1, occasions: ['alltag'] }
  const id = await trips.save(trip, [{ date: '2026-12-10', occasion: 'alltag', items: { top: 'a' } }], ['Ladekabel'], 1)
  expect(await db.trips.get(id)).toMatchObject({ ...trip, packItems: [{ text: 'Ladekabel', done: false }], packedItemIds: [], doneReminders: [] })
  await plansRepo(db).add({ top: 'z' }, '2026-12-10', 'combine', 1)
  await trips.save({ ...trip, id, name: 'Porto' }, [{ date: '2026-12-11', occasion: 'alltag', items: { top: 'b' } }], [], 2)
  expect((await db.trips.get(id))!.name).toBe('Porto')
  expect((await db.trips.get(id))!.packItems).toEqual([{ text: 'Ladekabel', done: false }]) // kept on edit
  expect((await db.plans.where('tripId').equals(id).toArray()).map((p) => [p.date, p.items.top, p.source])).toEqual([['2026-12-11', 'b', 'trip']])
  await trips.remove(id)
  expect(await db.trips.count()).toBe(0)
  expect((await db.plans.toArray()).map((p) => p.items.top)).toEqual(['z'])
})

test('settings round-trip', async () => {
  const settings = settingsRepo(db)
  expect(await settings.get('notWornDays')).toBeUndefined()
  await settings.set('notWornDays', 60)
  expect(await settings.get<number>('notWornDays')).toBe(60)
})

test('a reviewed job becomes an item with its images; discarding removes everything', async () => {
  const jobs = jobsRepo(db)
  const images = imagesRepo(db)
  const jobId = await jobs.add(new Blob(['photo']), 5)
  await db.jobs.update(jobId, {
    status: 'review',
    cutoutId: await images.put(new Blob(['cut'])),
    thumbnailId: await images.put(new Blob(['thumb'])),
    aiRaw: { category: 'jeans' },
  })
  const job = (await db.jobs.get(jobId))!
  const tags: ItemTags = {
    slot: 'bottom',
    category: 'jeans',
    colors: [],
    pattern: 'uni',
    styles: [],
    occasions: ['alltag'],
    seasons: [],
    warmth: 3,
    formality: 2,
    weatherSensitive: false,
  }
  const itemId = await jobs.save(jobId, tags, true, 99)
  expect(await db.jobs.count()).toBe(0)
  expect(await itemsRepo(db).get(itemId)).toMatchObject({
    ...tags,
    photoOriginalId: job.sourceImageId,
    photoCutoutId: job.cutoutId,
    thumbnailId: job.thumbnailId,
    aiRaw: { category: 'jeans' },
    userEdited: true,
    status: 'active',
    createdAt: 99,
  })
  expect(await db.images.count()).toBe(3)

  const other = await jobs.add(new Blob(['x']), 6)
  await jobs.discard(other)
  expect(await db.jobs.count()).toBe(0)
  expect(await db.images.count()).toBe(3)
})

test('saving the same outfit twice keeps one lookbook entry', async () => {
  const a = await outfitsRepo(db).save({ top: 't', bottom: 'b', shoes: 's' }, 'claudia', 1, 'alltag')
  await outfitsRepo(db).unsave(a)
  const b = await outfitsRepo(db).save({ shoes: 's', bottom: 'b', top: 't' }, 'manual', 2, 'alltag')
  expect(b).toBe(a)
  expect(await db.outfits.toArray()).toMatchObject([{ id: a, saved: true }])
  expect(await outfitsRepo(db).save({ top: 't', bottom: 'b', shoes: 's' }, 'manual', 3, 'date')).not.toBe(a)
})

test('wearing the same item twice on one day counts once', async () => {
  const id = await addShirt()
  await wearRepo(db).log([id], '2026-11-24', 5000)
  await wearRepo(db).log([id], '2026-11-24', 5500)
  expect(await itemsRepo(db).get(id)).toMatchObject({ wearCount: 1, lastWornAt: 5000 })
  expect(await db.wearLogs.count()).toBe(1)
})

test('chat history in order, single messages removable, clearable', async () => {
  const chat = chatRepo(db)
  await chat.add({ createdAt: 2, role: 'claudia', text: 'Hallo!', outfits: [{ top: 't', bottom: 'b' }] })
  const q = await chat.add({ createdAt: 1, role: 'user', text: 'Hi' })
  expect((await chat.list()).map((m) => m.text)).toEqual(['Hi', 'Hallo!'])
  await chat.remove(q)
  expect(await chat.list()).toHaveLength(1)
  await chat.clear()
  expect(await chat.list()).toEqual([])
})

test('a chat shop photo goes with its message (remove and clear)', async () => {
  const thumb = await imagesRepo(db).put(new Blob(['t']))
  const other = await imagesRepo(db).put(new Blob(['o']))
  const id = await chatRepo(db).add({ createdAt: 1, role: 'user', text: 'Passt das?', newPiece: { id: 'neu-1', thumbnailId: thumb } as Item })
  await chatRepo(db).remove(id)
  expect(await db.images.get(thumb)).toBeUndefined()
  const thumb2 = await imagesRepo(db).put(new Blob(['t2']))
  const inspo = await imagesRepo(db).put(new Blob(['i']))
  await chatRepo(db).add({ createdAt: 2, role: 'user', text: 'Und das?', newPiece: { id: 'neu-2', thumbnailId: thumb2 } as Item })
  await chatRepo(db).add({ createdAt: 3, role: 'user', text: 'Passt der Look?', inspoImageId: inspo })
  await chatRepo(db).clear()
  expect(await db.images.get(thumb2)).toBeUndefined()
  expect(await db.images.get(inspo)).toBeUndefined()
  expect(await db.images.get(other)).toBeDefined()
})

test('wearing an outfit also writes the feedback the engine learns from', async () => {
  const id = await addShirt()
  const logId = await wearRepo(db).wearOutfit([id], '2026-12-24', 1_700_000_000_000, { occasion: 'alltag' })
  expect(logId).toBeTruthy()
  const feedback = await db.feedback.toArray()
  expect(feedback).toHaveLength(1)
  expect(feedback[0]).toMatchObject({ itemIds: [id], verdict: 'wearToday', occasion: 'alltag' })
  expect(await db.wearLogs.count()).toBe(1)

  // the same pieces again on the same day: no second log, and the page must not claim one
  expect(await wearRepo(db).wearOutfit([id], '2026-12-24', 1_700_000_001_000)).toBeUndefined()
  expect(await db.wearLogs.count()).toBe(1)
  // and no second vote either: learnPreferences counts every row
  expect(await db.feedback.count()).toBe(1)
})

test('replacing a cutout keeps the original photo and drops the replaced images', async () => {
  const id = await addShirt()
  const before = await db.items.get(id)
  const cutout = new Blob(['wiped'], { type: 'image/webp' })
  const thumb = new Blob(['wiped-thumb'], { type: 'image/webp' })
  await itemsRepo(db).replaceCutout(id, cutout, thumb, 5000)
  const after = await db.items.get(id)
  expect(after!.photoOriginalId).toBe(before!.photoOriginalId)
  expect(after!.photoCutoutId).not.toBe(before!.photoCutoutId)
  expect(after!.updatedAt).toBe(5000)
  // the old cutout and thumbnail must not linger as orphans
  expect(await db.images.get(before!.photoCutoutId)).toBeUndefined()
  expect(await db.images.get(before!.thumbnailId)).toBeUndefined()
  expect(await db.images.get(after!.photoCutoutId)).toBeTruthy()
})

test('a job keeps its source photo when its cutout is replaced', async () => {
  const images = imagesRepo(db)
  const jobId = await jobsRepo(db).add(new Blob(['photo'], { type: 'image/webp' }), 1000)
  const [cutoutId, thumbnailId] = await Promise.all([images.put(new Blob(['c'])), images.put(new Blob(['t']))])
  await db.jobs.update(jobId, { cutoutId, thumbnailId })
  await jobsRepo(db).replaceCutout(jobId, new Blob(['c2']), new Blob(['t2']))
  const job = await db.jobs.get(jobId)
  expect(job!.cutoutId).not.toBe(cutoutId)
  expect(await db.images.get(cutoutId)).toBeUndefined()
  expect(await db.images.get(job!.sourceImageId)).toBeTruthy()
})
