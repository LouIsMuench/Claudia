import JSZip from 'jszip'
import type { ClaudiaDB } from '../../db/db'
import { messageImageIds } from '../../db/repositories'
import { BackupError } from '../../lib/errors'
import type { Avatar } from '../tryon/avatar'
import { CATEGORY_SLOT, type ChatMessage, type Feedback, type Id, type Item, type Outfit, type Plan, type SettingEntry, type Trip, type WearLog } from '../../types/domain'

// Backup = data.json + images/<id>. Secrets (API key) live in a separate database and are never included.
// Jobs are transient and not included; only images referenced by items/outfits/the avatar are, which also drops orphans.

const FORMAT = 'claudia-backup'
// 2: trips, plans and memory photos (Phase 7); an older app refuses such a file instead of dropping them
const VERSION = 2
/** UI flags that describe this device, not the wardrobe. */
const DEVICE_SETTINGS = new Set(['apiKeySet', 'onboarded', 'weather', 'dayTarget', 'notificationsDeclined', 'lastBackupAt', 'backupHintSnoozedAt'])

interface BackupData {
  format: typeof FORMAT
  version: number
  exportedAt: number
  items: Item[]
  outfits: Outfit[]
  wearLogs: WearLog[]
  feedback: Feedback[]
  settings: SettingEntry[]
  chat: ChatMessage[]
  /** since version 2 */
  trips?: Trip[]
  plans?: Plan[]
  /** image id → MIME type */
  images: Record<Id, string>
}

/**
 * A backup file is not trusted: an item with an unknown category would make rolesOf() return [undefined]
 * and crash the whole engine, leaving her with a blank app. Such items are dropped, a wrong slot is repaired.
 */
export function usableItems(raw: unknown): { items: Item[]; dropped: number } {
  const all = Array.isArray(raw) ? raw : []
  const items = all.flatMap((i: unknown) => {
    if (typeof i !== 'object' || i === null) return []
    const item = i as Item
    const slot = CATEGORY_SLOT[item.category]
    return typeof item.id === 'string' && slot ? [{ ...item, slot }] : []
  })
  return { items, dropped: all.length - items.length }
}

export async function exportBackup(db: ClaudiaDB, now: number): Promise<Uint8Array> {
  const [items, outfits, wearLogs, feedback, settings, chat, trips, plans] = await Promise.all([
    db.items.toArray(),
    db.outfits.toArray(),
    db.wearLogs.toArray(),
    db.feedback.toArray(),
    db.settings.toArray(),
    db.chat.toArray(),
    db.trips.toArray(),
    db.plans.toArray(),
  ])
  const avatar = settings.find((s) => s.key === 'avatar')?.value as Avatar | undefined
  const imageIds = [
    ...items.flatMap((i) => [i.photoOriginalId, i.photoCutoutId, i.thumbnailId]),
    ...outfits.flatMap((o) => (o.tryOnImageId ? [o.tryOnImageId] : [])),
    ...(avatar?.kind === 'photo' ? [avatar.imageId] : []),
    ...chat.flatMap(messageImageIds),
    ...wearLogs.flatMap((l) => l.photoIds ?? []),
  ]
  const zip = new JSZip()
  const images: Record<Id, string> = {}
  for (const img of await db.images.bulkGet(imageIds)) {
    if (!img) continue
    images[img.id] = img.blob.type
    zip.file(`images/${img.id}`, new Uint8Array(await img.blob.arrayBuffer()), { binary: true })
  }
  const data: BackupData = {
    format: FORMAT,
    version: VERSION,
    exportedAt: now,
    items,
    outfits,
    wearLogs,
    feedback,
    settings: settings.filter((s) => !DEVICE_SETTINGS.has(s.key)),
    chat,
    trips,
    plans,
    images,
  }
  zip.file('data.json', JSON.stringify(data))
  // images are already compressed; STORE keeps export fast on the phone
  return zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
}

/** Replaces the wardrobe with the backup's content. Device settings and the API key stay untouched. */
export async function importBackup(db: ClaudiaDB, file: Blob | Uint8Array): Promise<{ items: number; dropped: number }> {
  let zip: JSZip
  let data: BackupData
  try {
    zip = await JSZip.loadAsync(file)
    data = JSON.parse((await zip.file('data.json')?.async('string')) ?? '') as BackupData
  } catch {
    throw new BackupError('Diese Datei ist keine Claudia-Sicherung.')
  }
  if (data?.format !== FORMAT || !Array.isArray(data.items)) throw new BackupError('Diese Datei ist keine Claudia-Sicherung.')
  if (data.version > VERSION) throw new BackupError('Diese Sicherung ist von einer neueren Claudia-Version. Aktualisiere die App und versuch es noch einmal.')

  const { items, dropped } = usableItems(data.items)

  // read all images before touching the database, so a broken file changes nothing
  const images = await Promise.all(
    Object.entries(data.images ?? {}).map(async ([id, type]) => {
      const bytes = await zip.file(`images/${id}`)?.async('uint8array')
      if (!bytes) throw new BackupError('Die Sicherung ist unvollständig: Es fehlen Fotos.')
      return { id, blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type }) }
    }),
  )

  const tables = [db.items, db.images, db.outfits, db.wearLogs, db.feedback, db.settings, db.chat, db.jobs, db.trips, db.plans]
  await db.transaction('rw', tables, async () => {
    const keep = (await db.settings.toArray()).filter((s) => DEVICE_SETTINGS.has(s.key))
    await Promise.all(tables.map((t) => t.clear()))
    await db.images.bulkAdd(images)
    await db.items.bulkAdd(items)
    await db.outfits.bulkAdd(data.outfits ?? [])
    await db.wearLogs.bulkAdd(data.wearLogs ?? [])
    await db.feedback.bulkAdd(data.feedback ?? [])
    await db.chat.bulkAdd(data.chat ?? [])
    await db.trips.bulkAdd(data.trips ?? [])
    await db.plans.bulkAdd(data.plans ?? [])
    await db.settings.bulkPut([...(data.settings ?? []).filter((s) => !DEVICE_SETTINGS.has(s.key)), ...keep])
  })
  return { items: items.length, dropped }
}
