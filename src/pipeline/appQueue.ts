import { db } from '../db/db'
import { jobsRepo, imagesRepo, settingsRepo } from '../db/repositories'
import { BlockedError } from '../lib/errors'
import { chatJson } from '../services/openrouter/client'
import { addCost } from '../services/openrouter/costs'
import { getApiKey, getModels } from '../services/openrouter/settings'
import { classificationPrompt, classificationSchema, CUT_PROMPT, cutSchema, validateCut, validateDraft } from './classification'
import { cropCutout, cutoutForVision, jpegDataUrl } from './images'
import { createQueue, type QueueSteps } from './queue'
import { transformersSegmenter } from './segment/transformers'

// SPEC 0, Freistellen: ormbg (Apache-2.0), chosen in the comparison of step 1.6
const segmenter = transformersSegmenter({ id: 'onnx-community/ormbg-ONNX', wasmDtype: 'q8' })

/** 0..1 while the model downloads (first use only), else undefined. For useSyncExternalStore. */
let download: number | undefined
const listeners = new Set<() => void>()
const setDownload = (p: number | undefined) => {
  download = p
  listeners.forEach((l) => l())
}
export const modelDownload = {
  subscribe: (l: () => void) => (listeners.add(l), () => void listeners.delete(l)),
  get: () => download,
}

/** Resized photo → cropped cutout and thumbnail. Shared by the queue and the shop-check. */
export async function prepareCutout(photo: Blob) {
  try {
    const cutout = await segmenter.segment(photo, (p) => setDownload(p.phase === 'download' ? (p.progress ?? 0) : undefined))
    return await cropCutout(cutout)
  } catch (e) {
    console.error('segmentation failed', e)
    throw new Error('Das Freistellen hat nicht geklappt. Beim ersten Mal brauche ich Internet, um die Freistell-Hilfe zu laden. Versuch es gleich noch einmal.')
  } finally {
    setDownload(undefined)
  }
}

/** Vision call for one cutout, validated; the cost goes into the monthly counter. Throws BlockedError without a key. */
export const classifyCutout = (cutout: Blob) => classify(cutout, 'cutout')

/** Same call on the unprocessed photo: for a quick assessment (shop-check, chat) nothing needs cutting out first. */
export const classifyPhoto = (photo: Blob) => classify(photo, 'photo')

/** Queues a photo for the wardrobe: cut out, recognised and reviewed like any new photo. */
export async function addToWardrobe(photo: Blob) {
  await jobsRepo(db).add(photo, Date.now())
  void queue.kick()
}

async function classify(image: Blob, source: 'cutout' | 'photo') {
  const key = await getApiKey()
  if (!key) throw new BlockedError('Zum Erkennen brauche ich deinen API-Key. Trag ihn unter Mehr → Einstellungen ein.')
  const occasions = await settingsRepo(db).occasions()
  const { classify: model } = await getModels()
  const { json, cost } = await chatJson(key, {
    model,
    schemaName: 'clothing_item',
    schema: classificationSchema(occasions),
    messages: [
      { role: 'system', content: classificationPrompt(occasions, source) },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Beschreibe dieses Kleidungsstück.' },
          { type: 'image_url', image_url: { url: source === 'cutout' ? await cutoutForVision(image) : await jpegDataUrl(image, 1024) } },
        ],
      },
    ],
  })
  if (cost) await addCost(db, cost, Date.now())
  return { draft: validateDraft(json, occasions.map((o) => o.id)), json, cost }
}

/** Asks the recognition model for the cut of an already catalogued piece; the cost goes into the monthly counter. */
export async function describeCut(cutout: Blob): Promise<string | undefined> {
  const key = await getApiKey()
  if (!key) throw new BlockedError('Dafür brauche ich deinen API-Key. Trag ihn unter Mehr → Einstellungen ein.')
  const { classify: model } = await getModels()
  const { json, cost } = await chatJson(key, {
    model,
    schemaName: 'clothing_cut',
    schema: cutSchema,
    messages: [
      { role: 'system', content: CUT_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Beschreibe den Schnitt dieses Kleidungsstücks.' },
          { type: 'image_url', image_url: { url: await cutoutForVision(cutout) } },
        ],
      },
    ],
  })
  if (cost) await addCost(db, cost, Date.now())
  return validateCut(json)
}

const steps: QueueSteps = {
  async segment(job) {
    const photo = await imagesRepo(db).get(job.sourceImageId)
    if (!photo) throw new Error('Das Foto fehlt. Bitte füge es noch einmal hinzu.')
    const { cutout, thumbnail } = await prepareCutout(photo)
    // shortcut: if the app closes right here, these two images stay orphaned in the db (backups skip them); add a cleanup pass if storage ever matters
    return { cutoutId: await imagesRepo(db).put(cutout), thumbnailId: await imagesRepo(db).put(thumbnail) }
  },

  async classify(job) {
    const cutout = job.cutoutId && (await imagesRepo(db).get(job.cutoutId))
    if (!cutout) throw new Error('Das Foto fehlt. Bitte füge es noch einmal hinzu.')
    const { draft, json, cost } = await classifyCutout(cutout)
    return { draft, aiRaw: json, cost }
  },
}

/** The app's single queue. Started in main.tsx; kick() after adding photos, setting the key or when back online. */
export const queue = createQueue(db, steps, () => navigator.onLine)
