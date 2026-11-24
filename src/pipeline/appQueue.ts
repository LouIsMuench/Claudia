import { db } from '../db/db'
import { imagesRepo } from '../db/repositories'
import { cropCutout } from './images'
import { createQueue, type QueueSteps } from './queue'
import { noneSegmenter } from './segment/none'

const segmenter = noneSegmenter

const steps: QueueSteps = {
  async segment(job) {
    const photo = await imagesRepo(db).get(job.sourceImageId)
    if (!photo) throw new Error('Das Foto fehlt. Bitte füge es noch einmal hinzu.')
    const { cutout, thumbnail } = await cropCutout(await segmenter.segment(photo))
    // shortcut: if the app closes right here, these two images stay orphaned; a cleanup pass can come with backup (1.12)
    return { cutoutId: await imagesRepo(db).put(cutout), thumbnailId: await imagesRepo(db).put(thumbnail) }
  },
  classify: async () => ({}), // classification comes in step 1.8
}

/** The app's single queue. Started in main.tsx; kick() after adding photos or when back online. */
export const queue = createQueue(db, steps, () => navigator.onLine)
