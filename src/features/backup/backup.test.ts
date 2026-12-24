import 'fake-indexeddb/auto'
import JSZip from 'jszip'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../../db/db'
import { imagesRepo, itemsRepo, jobsRepo, settingsRepo, wearRepo } from '../../db/repositories'
import { BackupError } from '../../lib/errors'
import type { ColorProfile, Item } from '../../types/domain'
import { exportBackup, importBackup } from './backup'

let source: ClaudiaDB
let target: ClaudiaDB

beforeEach(() => {
  source = openDb(`src-${crypto.randomUUID()}`)
  target = openDb(`dst-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await source.delete()
  await target.delete()
})

const PROFILE: ColorProfile = { undertone: 'kuehl', skin: 'hell', contrast: 'hoch', hair: 'dunkelbraun', eyes: 'blau', colorType: 'winter', source: 'manual', updatedAt: 1 }
const bytes = (b: Blob | undefined) => b!.arrayBuffer().then((a) => [...new Uint8Array(a)])

async function fill(db: ClaudiaDB) {
  const images = imagesRepo(db)
  const [orig, cut, thumb] = await Promise.all([
    images.put(new Blob([new Uint8Array([1, 2, 3, 255])], { type: 'image/webp' })),
    images.put(new Blob([new Uint8Array([4, 5, 0, 6])], { type: 'image/webp' })),
    images.put(new Blob([new Uint8Array([7])], { type: 'image/webp' })),
  ])
  const id = await itemsRepo(db).add(
    {
      photoOriginalId: orig,
      photoCutoutId: cut,
      thumbnailId: thumb,
      slot: 'bottom',
      category: 'jeans',
      beltLoops: true,
      cut: 'high waist, weites Bein',
      price: 89.9,
      notes: 'nur kalt waschen',
      colors: [{ hex: '#1f2a44', name: 'navy', share: 1 }],
      pattern: 'logo',
      styles: ['cozy'],
      occasions: ['alltag'],
      seasons: ['winter'],
      warmth: 4,
      formality: 1,
      favorite: true,
      status: 'active',
      userEdited: true,
      aiRaw: { category: 'jeans' },
    },
    1000,
  )
  const logId = await wearRepo(db).log([id], '2026-11-24', 2000)
  await db.wearLogs.update(logId!, { note: 'Kino mit Lena', photoIds: [await images.put(new Blob([new Uint8Array([10, 11])], { type: 'image/jpeg' }))] })
  await db.trips.add({
    id: 't1',
    createdAt: 1,
    name: 'Lissabon',
    place: { name: 'Lissabon', lat: 38.7, lon: -9.1 },
    start: '2026-12-10',
    end: '2026-12-12',
    outfitsPerDay: 1,
    occasions: ['alltag'],
    packItems: [{ text: 'Ladekabel', done: false }],
    packedItemIds: [id],
    washedItemIds: [],
    doneReminders: ['wash'],
  })
  await db.plans.add({ id: 'p1', createdAt: 1, date: '2026-12-10', items: { bottom: id }, occasion: 'alltag', tripId: 't1', source: 'trip' })
  await settingsRepo(db).set('packTemplate', ['Ladekabel', 'Kulturbeutel'])
  await db.outfits.add({ id: 'o1', createdAt: 3000, items: { top: id }, source: 'manual', saved: true })
  await settingsRepo(db).set('avatar', { kind: 'photo', imageId: await images.put(new Blob([new Uint8Array([9])], { type: 'image/jpeg' })) })
  await settingsRepo(db).set('notWornDays', 45)
  await settingsRepo(db).set('profile', PROFILE)
  await settingsRepo(db).set('profileInEngine', false)
  await settingsRepo(db).set('claudiaNotes', [{ id: 'n', text: 'Lieber schlicht, ohne große Muster', target: 'chat', createdAt: 1 }])
  await settingsRepo(db).set('tuning', { hoodie: 1.5 })
  await settingsRepo(db).set('apiKeySet', true)
  await jobsRepo(db).add(new Blob(['pending photo']), 4000)
  const shopThumb = await images.put(new Blob([new Uint8Array([8])], { type: 'image/webp' }))
  await db.chat.add({ id: 'c1', createdAt: 5, role: 'user', text: 'Passt das?', newPiece: { id: 'neu-1', thumbnailId: shopThumb } as Item })
  await db.chat.add({ id: 'c2', createdAt: 6, role: 'user', text: 'Passt der Look?', inspoImageId: await images.put(new Blob([new Uint8Array([12])], { type: 'image/webp' })) })
}

test('export → import restores the same data and image bytes', async () => {
  await fill(source)
  const zip = await exportBackup(source, 5000)

  await settingsRepo(target).set('onboarded', true)
  await importBackup(target, zip)

  for (const table of ['items', 'outfits', 'wearLogs', 'feedback', 'chat', 'trips', 'plans'] as const)
    expect(await target[table].toArray()).toEqual(await source[table].toArray())

  const item = (await target.items.toArray())[0]!
  expect(item.beltLoops).toBe(true)
  expect(item.cut).toBe('high waist, weites Bein')
  for (const id of [item.photoOriginalId, item.photoCutoutId, item.thumbnailId]) {
    const [a, b] = await Promise.all([source.images.get(id), target.images.get(id)])
    expect(await bytes(b?.blob)).toEqual(await bytes(a?.blob))
    expect(b?.blob.type).toBe('image/webp')
  }

  // wardrobe settings travel, device flags and jobs do not
  expect(await settingsRepo(target).get('notWornDays')).toBe(45)
  expect(await settingsRepo(target).get('profile')).toEqual(PROFILE)
  expect(await settingsRepo(target).get('profileInEngine')).toBe(false)
  expect(await settingsRepo(target).get('claudiaNotes')).toEqual([{ id: 'n', text: 'Lieber schlicht, ohne große Muster', target: 'chat', createdAt: 1 }])
  expect(await settingsRepo(target).get('tuning')).toEqual({ hoodie: 1.5 })
  expect(await settingsRepo(target).get('apiKeySet')).toBeUndefined()
  expect(await settingsRepo(target).get('onboarded')).toBe(true)
  expect(await target.jobs.count()).toBe(0)
  expect(await target.images.count()).toBe(7) // item images + avatar + shop and inspo photo in the chat + memory photo; the job's photo is not exported
  const memory = (await target.wearLogs.toArray())[0]!
  expect(memory.note).toBe('Kino mit Lena')
  expect(await bytes((await target.images.get(memory.photoIds![0]!))?.blob)).toEqual([10, 11])
  expect(await settingsRepo(target).get('packTemplate')).toEqual(['Ladekabel', 'Kulturbeutel'])
  const avatar = await settingsRepo(target).get<{ imageId: string }>('avatar')
  expect(await bytes((await target.images.get(avatar!.imageId))?.blob)).toEqual([9])
})

test('import replaces existing data', async () => {
  await fill(source)
  await fill(target)
  await importBackup(target, await exportBackup(source, 5000))
  expect(await target.items.count()).toBe(1)
})

test('the backup never contains the API key', async () => {
  await fill(source)
  const zip = await JSZip.loadAsync(await exportBackup(source, 5000))
  const json = await zip.file('data.json')!.async('string')
  expect(json).not.toMatch(/apiKey|sk-or/)
})

test('a broken or foreign file changes nothing', async () => {
  await fill(target)
  await expect(importBackup(target, new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(BackupError)
  const foreign = new JSZip()
  foreign.file('data.json', JSON.stringify({ hello: 1 }))
  await expect(importBackup(target, await foreign.generateAsync({ type: 'uint8array' }))).rejects.toBeInstanceOf(BackupError)
  const incomplete = new JSZip()
  incomplete.file('data.json', JSON.stringify({ format: 'claudia-backup', version: 1, items: [], images: { x: 'image/webp' } }))
  await expect(importBackup(target, await incomplete.generateAsync({ type: 'uint8array' }))).rejects.toThrow(/unvollständig/)
  expect(await target.items.count()).toBe(1)
})

test('a version-1 backup without trips and plans still imports', async () => {
  await fill(target)
  const old = new JSZip()
  old.file('data.json', JSON.stringify({ format: 'claudia-backup', version: 1, exportedAt: 1, items: [], outfits: [], wearLogs: [], feedback: [], settings: [], chat: [], images: {} }))
  await importBackup(target, await old.generateAsync({ type: 'uint8array' }))
  expect(await target.trips.count()).toBe(0)
  expect(await target.plans.count()).toBe(0)
})

test('import drops items the engine could not use and repairs a wrong slot', async () => {
  await fill(source)
  const zip = await JSZip.loadAsync(await exportBackup(source, 10))
  const data = JSON.parse(await zip.file('data.json')!.async('string')) as { items: Item[] }
  const good = data.items[0]!
  data.items = [
    { ...good, slot: 'top' }, // wrong slot for category 'jeans': repaired, not dropped
    { ...good, id: 'broken', category: 'quatsch' as Item['category'] },
  ]
  zip.file('data.json', JSON.stringify(data))

  const result = await importBackup(target, await zip.generateAsync({ type: 'uint8array' }))
  expect(result).toEqual({ items: 1, dropped: 1 })
  const [item] = await target.items.toArray()
  expect(item?.slot).toBe('bottom')
})
