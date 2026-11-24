import type { ImageOp, ImageResponse } from './image.worker'

let worker: Worker | undefined
let nextId = 0
const pending = new Map<number, { resolve: (b: Blob[]) => void; reject: (e: Error) => void }>()

function run(op: ImageOp): Promise<Blob[]> {
  if (!worker) {
    worker = new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<ImageResponse>) => {
      const p = pending.get(data.id)
      pending.delete(data.id)
      if ('blobs' in data) p?.resolve(data.blobs)
      else p?.reject(new Error(data.error))
    }
  }
  const id = nextId++
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    worker!.postMessage({ ...op, id })
  })
}

/** Upright, longer edge ≤ 1600 px, WebP (SPEC 0, Speicherformat). */
export const resizePhoto = async (blob: Blob) => (await run({ op: 'resize', blob, max: 1600, quality: 0.85 }))[0]!

/** Crops a cutout to its content plus margin and makes the 400 px thumbnail. */
export async function cropCutout(cutout: Blob): Promise<{ cutout: Blob; thumbnail: Blob }> {
  const [c, t] = await run({ op: 'crop', blob: cutout, thumbSize: 400, quality: 0.85 })
  return { cutout: c!, thumbnail: t! }
}

/** Cutout on white, 768 px, as data: URL for the vision model (SPEC 5.3). */
export const cutoutForVision = (cutout: Blob) => jpegDataUrl(cutout, 768)

/** Image flattened on white (cutouts) as JPEG data: URL, longer edge ≤ max – what API providers accept everywhere. */
export async function jpegDataUrl(blob: Blob, max: number): Promise<string> {
  const [jpeg] = await run({ op: 'onWhite', blob, max, quality: 0.85 })
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('read failed'))
    reader.readAsDataURL(jpeg!)
  })
}
