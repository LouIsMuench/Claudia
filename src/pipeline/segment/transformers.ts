import type { Segmenter, SegmentProgress } from './types'
import type { Device, ModelSpec, SegmentEvent, SegmentRequest } from './transformers.worker'

export type { ModelSpec }
export type SegmentResult = Extract<SegmentEvent, { type: 'done' }>

let worker: Worker | undefined
let nextId = 0
const pending = new Map<number, { resolve: (r: SegmentResult) => void; reject: (e: Error) => void; onProgress?: (p: SegmentProgress) => void }>()
/** models that failed on WebGPU in this session; they run on WASM from then on */
const gpuFailed = new Set<string>()

function run(model: ModelSpec, blob: Blob, device: Device, onProgress?: (p: SegmentProgress) => void): Promise<SegmentResult> {
  if (!worker) {
    worker = new Worker(new URL('./transformers.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<SegmentEvent>) => {
      const p = pending.get(data.id)
      if (data.type === 'progress') return p?.onProgress?.({ phase: 'download', progress: data.total ? data.loaded / data.total : undefined })
      pending.delete(data.id)
      if (data.type === 'done') p?.resolve(data)
      else p?.reject(new Error(data.error))
    }
  }
  const id = nextId++
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress })
    worker!.postMessage({ id, blob, model, device } satisfies SegmentRequest)
  })
}

/** Runs one photo through a transformers.js model in the worker: WebGPU if available, else (or after a WebGPU error) WASM. */
export async function segmentWith(
  model: ModelSpec,
  blob: Blob,
  onProgress?: (p: SegmentProgress) => void,
  wasmOnly = false,
): Promise<SegmentResult> {
  if (!wasmOnly && !gpuFailed.has(model.id) && 'gpu' in navigator) {
    try {
      return await run(model, blob, 'webgpu', onProgress)
    } catch (e) {
      console.warn('WebGPU failed, falling back to WASM', e)
      gpuFailed.add(model.id)
      // ORT stays broken in that worker after a WebGPU error, so WASM gets a fresh one
      worker?.terminate()
      worker = undefined
    }
  }
  try {
    return await run(model, blob, 'wasm', onProgress)
  } catch (e) {
    // WASM failed too (offline on first use, …): the GPU was likely not the problem, so try it again next time
    gpuFailed.delete(model.id)
    throw e
  }
}

export const transformersSegmenter = (model: ModelSpec): Segmenter => ({
  segment: async (photo, onProgress) => (await segmentWith(model, photo, onProgress)).blob,
})
