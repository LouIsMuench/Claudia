import { useState } from 'react'
import { resizePhoto } from '../pipeline/images'
import { segmentWith, type ModelSpec } from '../pipeline/segment/transformers'

// Development only (lazy import behind import.meta.env.DEV, route /dev/freistellen): compares background removers
// on the photos in testdata/. RMBG (non-commercial) lives only here and never reaches the build.
// imgly (AGPL) was in the comparison too (SPEC 0, Freistellen) and was removed: it needs onnxruntime-web 1.21.

const PHOTOS = Object.entries(
  import.meta.glob<string>('/testdata/*.{jpeg,jpg,png,webp}', { query: '?url', import: 'default', eager: true }),
).map(([path, url]) => ({ name: path.split('/').pop()!, url }))

type Info = { url: string; loadMs: number; runMs: number; bytes: number; backend: string }
type Cell = { info?: Info; error?: string; progress?: number }
type Run = (photo: Blob, onProgress: (p: number) => void, wasmOnly: boolean) => Promise<Info>

const hasGpu = 'gpu' in navigator

const transformers =
  (model: ModelSpec): Run =>
  async (photo, onProgress, wasmOnly) => {
    const r = await segmentWith(model, photo, (p) => p.progress !== undefined && onProgress(p.progress), wasmOnly)
    return { url: URL.createObjectURL(r.blob), loadMs: r.loadMs, runMs: r.runMs, bytes: r.bytes, backend: `${r.device} · ${r.dtype}` }
  }

const COLUMNS: { name: string; note: string; run: Run }[] = [
  { name: 'BiRefNet_lite', note: 'MIT, 1024 px', run: transformers({ id: 'onnx-community/BiRefNet_lite-ONNX', wasmDtype: 'fp32' }) },
  {
    name: 'BiRefNet_lite-512',
    note: 'MIT, 512 px',
    run: transformers({ id: 'studioludens/birefnet-lite-512', wasmDtype: 'fp32', modelType: 'birefnet' }),
  },
  { name: 'ormbg', note: 'Apache-2.0, ISNet', run: transformers({ id: 'onnx-community/ormbg-ONNX', wasmDtype: 'q8' }) },
  {
    name: 'RMBG-1.4',
    note: 'nicht-kommerziell, nur Vergleich',
    run: transformers({ id: 'briaai/RMBG-1.4', wasmDtype: 'q8', modelType: 'isnet' }),
  },
]
// Full BiRefNet is left out: 490 MB (fp16) to 973 MB (fp32), too big for a phone.

const s = (ms: number) => `${(ms / 1000).toFixed(1)} s`
const mb = (bytes: number) => (bytes ? `${Math.round(bytes / 1e6)} MB` : 'aus Cache')

export default function CutoutCompare() {
  const [cells, setCells] = useState<Record<string, Cell>>({})
  const [busy, setBusy] = useState<string>()
  const [white, setWhite] = useState(false)
  const [wasmOnly, setWasmOnly] = useState(false)

  const set = (key: string, cell: Cell) => setCells((c) => ({ ...c, [key]: cell }))

  async function runColumn(col: (typeof COLUMNS)[number]) {
    setBusy(col.name)
    for (const photo of PHOTOS) {
      const key = `${col.name}:${photo.name}`
      set(key, { progress: 0 })
      try {
        // same input as the app: upright, ≤ 1600 px WebP
        const blob = await resizePhoto(await (await fetch(photo.url)).blob())
        set(key, { info: await col.run(blob, (progress) => setCells((c) => (c[key]?.info ? c : { ...c, [key]: { progress } })), wasmOnly) })
      } catch (e) {
        console.error(col.name, photo.name, e)
        set(key, { error: String(e) })
      }
    }
    setBusy(undefined)
  }

  const bg = white
    ? 'bg-white'
    : 'bg-[repeating-conic-gradient(#ccc_0_25%,#fff_0_50%)] bg-size-[16px_16px]'

  return (
    <div className="p-3 text-sm">
      <h1 className="text-lg font-semibold">Freistellen – Vergleich (nur Entwicklung)</h1>
      <p className="text-xs opacity-70">
        WebGPU: {hasGpu ? 'ja' : 'nein'} · crossOriginIsolated: {String(self.crossOriginIsolated)} (ohne: WASM nur 1 Thread) ·
        Erster WebGPU-Lauf enthält Shader-Kompilierung · „Laden“ = Download/Initialisierung, nur beim ersten Foto
      </p>
      <div className="my-2 flex flex-wrap gap-2">
        {COLUMNS.map((col) => (
          <button
            key={col.name}
            disabled={!!busy}
            onClick={() => runColumn(col)}
            className="min-h-11 rounded-full border px-4 disabled:opacity-40"
          >
            {busy === col.name ? `${col.name} läuft …` : `${col.name} starten`}
          </button>
        ))}
        <button onClick={() => setWhite((w) => !w)} className="min-h-11 rounded-full border px-4">
          {white ? 'Schachbrett' : 'Weiß'}
        </button>
        <label className="flex min-h-11 items-center gap-2 px-2">
          <input type="checkbox" checked={wasmOnly} onChange={(e) => setWasmOnly(e.target.checked)} />
          nur WASM
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              <th>Original</th>
              {COLUMNS.map((col) => (
                <th key={col.name}>
                  {col.name} <span className="font-normal opacity-60">({col.note})</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PHOTOS.map((photo) => (
              <tr key={photo.name}>
                <td className="w-56 align-top">
                  <img src={photo.url} alt={photo.name} className="w-56" />
                </td>
                {COLUMNS.map((col) => {
                  const cell = cells[`${col.name}:${photo.name}`]
                  return (
                    <td key={col.name} className="w-56 align-top">
                      {cell?.info && (
                        <>
                          <img src={cell.info.url} alt="" className={`w-56 ${bg}`} />
                          <div className="text-xs">
                            Laden {s(cell.info.loadMs)} · Rechnen {s(cell.info.runMs)}
                            <br />
                            {mb(cell.info.bytes)} · {cell.info.backend}
                          </div>
                        </>
                      )}
                      {cell?.progress !== undefined && `Lädt … ${Math.round(cell.progress * 100)} %`}
                      {cell?.error && <span className="text-xs text-red-700">{cell.error}</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
