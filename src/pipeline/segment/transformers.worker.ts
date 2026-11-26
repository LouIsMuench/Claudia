// Background removal with transformers.js, off the main thread. One model is loaded at a time.
// The device is fixed per request; falling back from WebGPU to WASM needs a fresh worker (see transformers.ts).
import { env, pipeline, RawImage, type BackgroundRemovalPipeline, type PretrainedConfig, type ProgressInfo } from '@huggingface/transformers'
import ortMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url'
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'

// Our own copy instead of transformers.js' default (cdn.jsdelivr.net): no extra host in the CSP, and the same
// asyncify build it would pick. transformers.js caches both files itself (env.useWasmCache), so offline works.
env.backends.onnx.wasm!.wasmPaths = { mjs: ortMjs, wasm: ortWasm }

export type Device = 'webgpu' | 'wasm'
export type ModelSpec = {
  id: string
  /** dtype on WASM; WebGPU uses fp16 if the GPU can, else fp32 */
  wasmDtype: 'fp32' | 'q8'
  /** for repos whose config.json names an architecture the background-removal pipeline does not map */
  modelType?: string
}
export type SegmentRequest = { id: number; blob: Blob; model: ModelSpec; device: Device }
export type SegmentEvent =
  | { id: number; type: 'progress'; loaded: number; total: number }
  | { id: number; type: 'done'; blob: Blob; device: Device; dtype: string; bytes: number; loadMs: number; runMs: number }
  | { id: number; type: 'error'; error: string }

type Loaded = { key: string; pipe: BackgroundRemovalPipeline; dtype: string; bytes: number }
let loaded: Promise<Loaded> | undefined

const MODEL_FILE = { fp32: 'model.onnx', fp16: 'model_fp16.onnx', q8: 'model_quantized.onnx' } as const

/** transformers.js reports progress for cache hits too; the UI should only hear about real downloads. */
async function isCached(model: ModelSpec, dtype: keyof typeof MODEL_FILE) {
  const keys = await (await caches.open(env.cacheKey)).keys()
  return keys.some((r) => r.url.endsWith(`/${model.id}/resolve/main/onnx/${MODEL_FILE[dtype]}`))
}

async function load(model: ModelSpec, device: Device, onProgress: (loaded: number, total: number) => void): Promise<Loaded> {
  let dtype: keyof typeof MODEL_FILE = model.wasmDtype
  if (device === 'webgpu') {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu
    const adapter = await gpu?.requestAdapter()
    if (!adapter) throw new Error('no WebGPU adapter')
    dtype = adapter.features.has('shader-f16') ? 'fp16' : 'fp32'
  }
  let bytes = 0
  const silent = await isCached(model, dtype).catch(() => false)
  const progress_callback = (p: ProgressInfo) => {
    if (p.status !== 'progress_total') return
    bytes = p.total
    if (!silent) onProgress(p.loaded, p.total)
  }
  const config = model.modelType ? ({ model_type: model.modelType } as unknown as PretrainedConfig) : undefined
  const pipe = await pipeline('background-removal', model.id, { device, dtype, config, progress_callback })
  // some GPUs load the model but fail on the first run (e.g. too many storage buffers per shader): find out now
  if (device === 'webgpu') await pipe(new RawImage(new Uint8ClampedArray(8 * 8 * 3), 8, 8, 3))
  return { key: `${model.id}@${device}`, pipe, dtype, bytes }
}

self.onmessage = async ({ data }: MessageEvent<SegmentRequest>) => {
  const { id, blob, model, device } = data
  const post = (e: SegmentEvent) => self.postMessage(e)
  try {
    const t0 = performance.now()
    const prev = await loaded?.catch(() => undefined) // a failed load is simply retried
    if (prev?.key !== `${model.id}@${device}`) {
      await prev?.pipe.dispose()
      loaded = load(model, device, (l, t) => post({ id, type: 'progress', loaded: l, total: t }))
    }
    const l = await loaded!
    const t1 = performance.now()
    const out = await l.pipe(await RawImage.fromBlob(blob))
    const image = Array.isArray(out) ? out[0]! : out
    const result = await image.toBlob('image/png')
    post({ id, type: 'done', blob: result, device, dtype: l.dtype, bytes: l.bytes, loadMs: t1 - t0, runMs: performance.now() - t1 })
  } catch (e) {
    post({ id, type: 'error', error: String(e) })
  }
}
