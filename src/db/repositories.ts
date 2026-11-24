import { DEFAULT_OCCASIONS, type Id, type Item, type Occasion } from '../types/domain'
import type { ClaudiaDB } from './db'

const newId = () => crypto.randomUUID()

export type NewItem = Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'wearCount' | 'lastWornAt'>

export const imagesRepo = (db: ClaudiaDB) => ({
  put: (blob: Blob): Promise<Id> => db.images.add({ id: newId(), blob }),
  get: async (id: Id) => (await db.images.get(id))?.blob,
})

export const itemsRepo = (db: ClaudiaDB) => ({
  async add(item: NewItem, now: number): Promise<Id> {
    return db.items.add({ ...item, id: newId(), createdAt: now, updatedAt: now, wearCount: 0 })
  },
  get: (id: Id) => db.items.get(id),
  active: () => db.items.where('status').equals('active').toArray(),
  async update(id: Id, changes: Partial<NewItem>, now: number) {
    await db.items.update(id, { ...changes, updatedAt: now })
  },
  /** Deletes the item together with its images. */
  async remove(id: Id) {
    await db.transaction('rw', db.items, db.images, async () => {
      const item = await db.items.get(id)
      if (!item) return
      await db.images.bulkDelete([item.photoOriginalId, item.photoCutoutId, item.thumbnailId])
      await db.items.delete(id)
    })
  },
})

export const jobsRepo = (db: ClaudiaDB) => ({
  /** Stores the prepared photo and queues it for processing. */
  async add(photo: Blob, now: number): Promise<Id> {
    return db.transaction('rw', db.images, db.jobs, async () => {
      const sourceImageId = await imagesRepo(db).put(photo)
      return db.jobs.add({ id: newId(), createdAt: now, status: 'waiting', sourceImageId })
    })
  },
})

export const wearRepo = (db: ClaudiaDB) => ({
  /** Logs a wear and bumps wearCount/lastWornAt of every item atomically. */
  async log(itemIds: Id[], date: string, now: number, outfitId?: Id): Promise<Id> {
    return db.transaction('rw', db.wearLogs, db.items, async () => {
      const id = await db.wearLogs.add({ id: newId(), date, itemIds, outfitId })
      await db.items
        .where('id')
        .anyOf(itemIds)
        .modify((item) => {
          item.wearCount += 1
          item.lastWornAt = now
        })
      return id
    })
  },
})

export const settingsRepo = (db: ClaudiaDB) => ({
  get: async <T>(key: string): Promise<T | undefined> => (await db.settings.get(key))?.value as T | undefined,
  set: (key: string, value: unknown) => db.settings.put({ key, value }),
  occasions: async (): Promise<readonly Occasion[]> =>
    ((await db.settings.get('occasions'))?.value as Occasion[] | undefined) ?? DEFAULT_OCCASIONS,
})
