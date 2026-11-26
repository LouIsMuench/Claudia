import { Dexie, type EntityTable } from 'dexie'
import type { ChatMessage, Feedback, Item, Job, Outfit, Plan, SettingEntry, StoredImage, Trip, WearLog } from '../types/domain'

export type ClaudiaDB = Dexie & {
  items: EntityTable<Item, 'id'>
  images: EntityTable<StoredImage, 'id'>
  outfits: EntityTable<Outfit, 'id'>
  wearLogs: EntityTable<WearLog, 'id'>
  feedback: EntityTable<Feedback, 'id'>
  jobs: EntityTable<Job, 'id'>
  settings: EntityTable<SettingEntry, 'key'>
  chat: EntityTable<ChatMessage, 'id'>
  trips: EntityTable<Trip, 'id'>
  plans: EntityTable<Plan, 'id'>
}

export function openDb(name = 'claudia'): ClaudiaDB {
  const db = new Dexie(name) as ClaudiaDB
  // Never change an existing version: add db.version(2).stores(...).upgrade(...) instead.
  db.version(1).stores({
    items: 'id, slot, category, status, createdAt, lastWornAt, *occasions',
    images: 'id',
    outfits: 'id, createdAt, source',
    wearLogs: 'id, date, *itemIds, outfitId',
    feedback: 'id, createdAt, *itemIds',
    jobs: 'id, status, createdAt',
    settings: 'key',
    chat: 'id, createdAt',
  })
  // Phase 7: new tables only, nothing to migrate (new WearLog fields are not indexed)
  db.version(2).stores({ trips: 'id, start, end', plans: 'id, date, tripId' })
  return db
}

export const db = openDb()
