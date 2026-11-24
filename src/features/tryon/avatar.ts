import type { ClaudiaDB } from '../../db/db'
import { imagesRepo, settingsRepo } from '../../db/repositories'
import type { Id } from '../../types/domain'

/** Settings entry 'avatar': her own full-body photo, or the neutral figure (described in the prompt, no image). */
export type Avatar = { kind: 'photo'; imageId: Id } | { kind: 'placeholder' }

export const PLACEHOLDER_AVATAR_ID = 'placeholder'

/** Cache key part: a new photo gets a new image id, so old try-ons no longer count as cached. */
export const avatarId = (a: Avatar) => (a.kind === 'photo' ? a.imageId : PLACEHOLDER_AVATAR_ID)

export const avatarRepo = (db: ClaudiaDB) => ({
  get: () => settingsRepo(db).get<Avatar>('avatar'),
  /** Stores a new photo (already resized) and deletes the previous one. */
  async setPhoto(photo: Blob) {
    await db.transaction('rw', db.images, db.settings, async () => {
      const prev = await settingsRepo(db).get<Avatar>('avatar')
      const imageId = await imagesRepo(db).put(photo)
      await settingsRepo(db).set('avatar', { kind: 'photo', imageId } satisfies Avatar)
      if (prev?.kind === 'photo') await db.images.delete(prev.imageId)
    })
  },
  async setPlaceholder() {
    await db.transaction('rw', db.images, db.settings, async () => {
      const prev = await settingsRepo(db).get<Avatar>('avatar')
      await settingsRepo(db).set('avatar', { kind: 'placeholder' } satisfies Avatar)
      if (prev?.kind === 'photo') await db.images.delete(prev.imageId)
    })
  },
})
