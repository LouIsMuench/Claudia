import { DEFAULT_OCCASIONS, type ChatMessage, type Feedback, type Id, type Item, type ItemTags, type Occasion, type Outfit, type OutfitItems, type Plan, type Trip } from '../types/domain'
import { newId } from '../lib/id'
import type { ClaudiaDB } from './db'
import type { Weather } from '../engine/types'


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
  /** After she rubbed something away on an existing piece; the replaced images go, the original photo stays. */
  async replaceCutout(id: Id, cutout: Blob, thumbnail: Blob, now: number) {
    await db.transaction('rw', db.items, db.images, async () => {
      const item = await db.items.get(id)
      if (!item) return
      const images = imagesRepo(db)
      const [photoCutoutId, thumbnailId] = [await images.put(cutout), await images.put(thumbnail)]
      await db.items.update(id, { photoCutoutId, thumbnailId, updatedAt: now })
      await db.images.bulkDelete([item.photoCutoutId, item.thumbnailId])
    })
  },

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
  /** Turns a reviewed job into an item (its images move over) and removes the job. */
  async save(jobId: Id, tags: ItemTags, userEdited: boolean, now: number): Promise<Id> {
    return db.transaction('rw', db.jobs, db.items, async () => {
      const job = await db.jobs.get(jobId)
      if (!job?.cutoutId || !job.thumbnailId) throw new Error('job not ready')
      const id = await itemsRepo(db).add(
        {
          ...tags,
          photoOriginalId: job.sourceImageId,
          photoCutoutId: job.cutoutId,
          thumbnailId: job.thumbnailId,
          favorite: false,
          status: 'active',
          aiRaw: job.aiRaw,
          userEdited,
        },
        now,
      )
      await db.jobs.delete(jobId)
      return id
    })
  },
  /** After she rubbed something away: the job keeps everything but its cutout, the replaced images go. */
  async replaceCutout(jobId: Id, cutout: Blob, thumbnail: Blob) {
    await db.transaction('rw', db.jobs, db.images, async () => {
      const job = await db.jobs.get(jobId)
      if (!job) return
      const images = imagesRepo(db)
      const [cutoutId, thumbnailId] = [await images.put(cutout), await images.put(thumbnail)]
      await db.jobs.update(jobId, { cutoutId, thumbnailId })
      await db.images.bulkDelete([job.cutoutId, job.thumbnailId].filter((x): x is Id => !!x))
    })
  },

  /** Deletes a job with all its images. */
  async discard(jobId: Id) {
    await db.transaction('rw', db.jobs, db.images, async () => {
      const job = await db.jobs.get(jobId)
      if (!job) return
      await db.images.bulkDelete([job.sourceImageId, job.cutoutId, job.thumbnailId].filter((x): x is Id => !!x))
      await db.jobs.delete(jobId)
    })
  },
})

export const wearRepo = (db: ClaudiaDB) => ({
  /**
   * Logs a wear and bumps wearCount/lastWornAt of every item atomically.
   * Items already logged that day are not counted again; if all were, nothing is logged.
   */
  async log(itemIds: Id[], date: string, now: number, outfitId?: Id): Promise<Id | undefined> {
    return db.transaction('rw', db.wearLogs, db.items, async () => {
      const already = new Set((await db.wearLogs.where('date').equals(date).toArray()).flatMap((l) => l.itemIds))
      const fresh = itemIds.filter((i) => !already.has(i))
      if (!fresh.length) return undefined
      const id = await db.wearLogs.add({ id: newId(), date, itemIds, outfitId })
      await db.items
        .where('id')
        .anyOf(fresh)
        .modify((item) => {
          item.wearCount += 1
          item.lastWornAt = now
        })
      return id
    })
  },
  /**
   * "Heute anziehen" from anywhere: the wear log plus the feedback the engine learns from.
   * Without the feedback an outfit she really wore teaches Claudia nothing and still shows up in today's stack.
   * Returns the new log id, or undefined when every piece was already logged today (then nothing was written).
   */
  async wearOutfit(itemIds: Id[], date: string, now: number, ctx: { occasion?: Id; weather?: Weather; outfitId?: Id } = {}): Promise<Id | undefined> {
    // the log first: a second tap on the same day must not become a second vote for the engine
    const logId = await wearRepo(db).log(itemIds, date, now, ctx.outfitId)
    if (logId) await feedbackRepo(db).add({ itemIds, verdict: 'wearToday', occasion: ctx.occasion, weatherSnapshot: ctx.weather, createdAt: now })
    return logId
  },

  /** Memory of the day (Phase 7.3); an empty note is removed. */
  setNote: (logId: Id, note: string) => db.wearLogs.update(logId, { note: note.trim() || undefined }),
  addPhoto: (logId: Id, photo: Blob): Promise<Id> =>
    db.transaction('rw', db.wearLogs, db.images, async () => {
      const id = await imagesRepo(db).put(photo)
      await db.wearLogs.where('id').equals(logId).modify((l) => {
        l.photoIds = [...(l.photoIds ?? []), id]
      })
      return id
    }),
  removePhoto: (logId: Id, photoId: Id) =>
    db.transaction('rw', db.wearLogs, db.images, async () => {
      await db.wearLogs.where('id').equals(logId).modify((l) => {
        l.photoIds = l.photoIds?.filter((p) => p !== photoId)
      })
      await db.images.delete(photoId)
    }),
})

/** Outfits planned for a day (Phase 7.4); `date` is a local day. */
export const plansRepo = (db: ClaudiaDB) => ({
  add: (items: OutfitItems, date: string, source: Plan['source'], now: number, occasion?: Id): Promise<Id> =>
    db.plans.add({ id: newId(), createdAt: now, date, items, source, ...(occasion ? { occasion } : {}) }),
  move: (id: Id, date: string) => db.plans.update(id, { date }),
  remove: (id: Id) => db.plans.delete(id),
  between: (from: string, to: string) => db.plans.where('date').between(from, to, true, true).toArray(),
})

type TripFields = Pick<Trip, 'name' | 'place' | 'start' | 'end' | 'outfitsPerDay' | 'occasions' | 'weather'> & { id?: Id }

/** Trips (Phase 7.8): saving replaces the trip's plans in one go; a new trip starts its packing list from the template. */
export const tripsRepo = (db: ClaudiaDB) => ({
  save: (trip: TripFields, outfits: { date: string; occasion: Id; items: OutfitItems }[], packTemplate: string[], now: number): Promise<Id> =>
    db.transaction('rw', db.trips, db.plans, async () => {
      const old = trip.id ? await db.trips.get(trip.id) : undefined
      const id = old?.id ?? newId()
      await db.trips.put({
        packItems: packTemplate.map((text) => ({ text, done: false })),
        packedItemIds: [],
        washedItemIds: [],
        doneReminders: [],
        createdAt: now,
        ...old,
        ...trip,
        id,
      })
      await db.plans.where('tripId').equals(id).delete()
      await db.plans.bulkAdd(outfits.map((o) => ({ id: newId(), createdAt: now, date: o.date, items: o.items, occasion: o.occasion, tripId: id, source: 'trip' as const })))
      return id
    }),
  remove: (id: Id) =>
    db.transaction('rw', db.trips, db.plans, async () => {
      await db.plans.where('tripId').equals(id).delete()
      await db.trips.delete(id)
    }),
})

export const outfitsRepo = (db: ClaudiaDB) => ({
  /** Saves an outfit to the lookbook; the same combination (and occasion) is stored only once. */
  async save(items: OutfitItems, source: Outfit['source'], now: number, occasion?: Id): Promise<Id> {
    const key = outfitKey(items)
    const existing = (await db.outfits.toArray()).find((o) => outfitKey(o.items) === key && o.occasion === occasion)
    if (existing) {
      if (!existing.saved) await db.outfits.update(existing.id, { saved: true })
      return existing.id
    }
    return db.outfits.add({ id: newId(), createdAt: now, items, occasion, source, saved: true })
  },
  unsave: (id: Id) => db.outfits.update(id, { saved: false }),
})

/** Same pieces → same key, whatever the order of accessories. */
export const outfitKey = (o: OutfitItems) =>
  [o.top, o.bottom, o.onepiece, o.shoes, o.outerwear, o.layer, o.belt, ...(o.accessories ?? []).toSorted()].map((x) => x ?? '').join('|')

export const feedbackRepo = (db: ClaudiaDB) => ({
  add: (f: Omit<Feedback, 'id'>) => db.feedback.add({ ...f, id: newId() }),
})

/** Images that belong to a chat message (shop photo, inspo) and go with it. */
export const messageImageIds = (m: ChatMessage) => [m.newPiece?.thumbnailId, m.inspoImageId].filter((id): id is Id => !!id)

export const chatRepo = (db: ClaudiaDB) => ({
  add: (m: Omit<ChatMessage, 'id'>) => db.chat.add({ ...m, id: newId() }),
  // a shop or inspo photo belongs to its message and goes with it
  remove: (id: Id) =>
    db.transaction('rw', db.chat, db.images, async () => {
      const m = await db.chat.get(id)
      if (m) await db.images.bulkDelete(messageImageIds(m))
      await db.chat.delete(id)
    }),
  list: () => db.chat.orderBy('createdAt').toArray(),
  clear: () =>
    db.transaction('rw', db.chat, db.images, async () => {
      await db.images.bulkDelete((await db.chat.toArray()).flatMap(messageImageIds))
      await db.chat.clear()
    }),
})

export const settingsRepo = (db: ClaudiaDB) => ({
  get: async <T>(key: string): Promise<T | undefined> => (await db.settings.get(key))?.value as T | undefined,
  set: (key: string, value: unknown) => db.settings.put({ key, value }),
  occasions: async (): Promise<readonly Occasion[]> =>
    ((await db.settings.get('occasions'))?.value as Occasion[] | undefined) ?? DEFAULT_OCCASIONS,
})
