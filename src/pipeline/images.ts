import type { ImageRequest, ImageResponse } from './image.worker'

type Op = Omit<ImageRequest, 'id'>

let worker: Worker | undefined
let nextId = 0
const pending = new Map<number, { resolve: (b: Blob) => void; reject: (e: Error) => void }>()

function run(op: Op): Promise<Blob> {
  worker ??= new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<ImageResponse>) => {
    const p = pending.get(data.id)
    pending.delete(data.id)
    if ('blob' in data) p?.resolve(data.blob)
    else p?.reject(new Error(data.error))
  }
  const id = nextId++
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    worker!.postMessage({ ...op, id } as ImageRequest)
  })
}

/** Upright, longer edge ≤ 1600 px, WebP (SPEC 0, Speicherformat). */
export const resizePhoto = (blob: Blob) => run({ op: 'resize', blob, max: 1600, quality: 0.85 })
