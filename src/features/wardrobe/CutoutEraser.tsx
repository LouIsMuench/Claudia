import { useEffect, useRef, useState } from 'react'
import { db } from '../../db/db'
import { imagesRepo } from '../../db/repositories'
import { findOffset } from '../../pipeline/geometry'
import { cropCutout } from '../../pipeline/images'
import type { Id } from '../../types/domain'

/** Brush widths as a share of the longer edge, so they feel the same on every photo. */
const BRUSH = { fein: 0.02, grob: 0.08 }
type Brush = keyof typeof BRUSH
/** Steps she can take back. Each one is a full frame in memory, so this stays small. */
const UNDO_STEPS = 3

async function photoPattern(cutout: HTMLCanvasElement, originalId: Id): Promise<CanvasPattern | undefined> {
  const blob = await imagesRepo(db).get(originalId)
  if (!blob) return undefined
  const bitmap = await createImageBitmap(blob)
  const full = new OffscreenCanvas(bitmap.width, bitmap.height)
  const c = full.getContext('2d', { willReadFrequently: true })!
  c.drawImage(bitmap, 0, 0)
  bitmap.close()
  const at = findOffset(
    cutout.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, cutout.width, cutout.height),
    c.getImageData(0, 0, full.width, full.height),
  )
  const pattern = at && c.createPattern(full, 'no-repeat')
  pattern?.setTransform(new DOMMatrix().translate(-at!.x, -at!.y))
  return pattern ?? undefined
}

/**
 * Wipes the hanger, a hand or a scrap of background out of a cutout by hand (PLAN 1.13).
 * "Zurückholen" paints the original photo back in, for light fabric the segmenter took for the wall (PLAN 9.15).
 * The original photo itself is never changed.
 */
export function CutoutEraser({ imageId, originalId, onDone, onCancel }: { imageId: Id; originalId: Id; onDone: (cutout: Blob, thumbnail: Blob) => Promise<void>; onCancel: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const undos = useRef<ImageData[]>([])
  const last = useRef<{ x: number; y: number }>(undefined)
  const [brush, setBrush] = useState<Brush>('fein')
  const [restoring, setRestoring] = useState(false)
  /** the original photo, shifted to where the cutout sits in it; missing = nothing to paint back from */
  const [photo, setPhoto] = useState<CanvasPattern>()
  const [steps, setSteps] = useState(0)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let bitmap: ImageBitmap | undefined
    void (async () => {
      const blob = await imagesRepo(db).get(imageId)
      const canvas = canvasRef.current
      if (!blob || !canvas) return
      bitmap = await createImageBitmap(blob)
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      canvas.getContext('2d', { willReadFrequently: true })?.drawImage(bitmap, 0, 0)
      const pattern = await photoPattern(canvas, originalId)
      setPhoto(() => pattern)
      setReady(true)
    })()
    return () => bitmap?.close()
  }, [imageId, originalId])

  const ctx = () => canvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? undefined

  const pointAt = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!
    const box = canvas.getBoundingClientRect()
    return { x: ((e.clientX - box.left) / box.width) * canvas.width, y: ((e.clientY - box.top) / box.height) * canvas.height }
  }

  const start = (e: React.PointerEvent) => {
    const c = ctx()
    const canvas = canvasRef.current
    if (!c || !canvas || busy || !ready) return
    e.currentTarget.setPointerCapture(e.pointerId)
    undos.current = [...undos.current, c.getImageData(0, 0, canvas.width, canvas.height)].slice(-UNDO_STEPS)
    setSteps(undos.current.length)
    last.current = pointAt(e)
    erase(e) // a single tap must rub something away too
  }

  const erase = (e: React.PointerEvent) => {
    const c = ctx()
    const canvas = canvasRef.current
    if (!c || !canvas || !last.current) return
    const to = pointAt(e)
    if (restoring && photo) c.strokeStyle = photo
    c.globalCompositeOperation = restoring ? 'source-over' : 'destination-out'
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.lineWidth = Math.max(canvas.width, canvas.height) * BRUSH[brush]
    c.beginPath()
    c.moveTo(last.current.x, last.current.y)
    c.lineTo(to.x, to.y)
    c.stroke()
    c.globalCompositeOperation = 'source-over'
    last.current = to
  }

  const undo = () => {
    const frame = undos.current.pop()
    const c = ctx()
    if (frame && c) c.putImageData(frame, 0, 0)
    setSteps(undos.current.length)
  }

  const save = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setBusy(true)
    setError(false)
    try {
      const edited = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85))
      if (!edited) throw new Error('canvas.toBlob returned nothing')
      // the crop runs again: without the hanger the piece sits differently in the frame
      const { cutout, thumbnail } = await cropCutout(edited)
      await onDone(cutout, thumbnail)
    } catch (e) {
      console.error('saving the wiped cutout failed', e)
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  const chip = (on: boolean) =>
    `min-h-11 rounded-full px-4 font-medium ${on ? 'bg-accent text-on-accent' : 'border border-border active:bg-surface-2'}`

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{restoring ? 'Wisch über Stellen, die fehlen. Sie kommen aus deinem Foto zurück.' : 'Wisch über das, was weg soll – Bügel, Hand, ein Stück Hintergrund.'} Das Foto selbst bleibt unberührt.</p>
      <canvas
        ref={canvasRef}
        onPointerDown={start}
        onPointerMove={(e) => e.buttons && erase(e)}
        onPointerUp={() => (last.current = undefined)}
        onPointerCancel={() => (last.current = undefined)}
        className="w-full rounded-card bg-surface-2 [touch-action:none]"
      />
      {photo && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={!restoring} onClick={() => setRestoring(false)} className={chip(!restoring)}>
            Wegwischen
          </button>
          <button type="button" aria-pressed={restoring} onClick={() => setRestoring(true)} className={chip(restoring)}>
            Zurückholen
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={brush === 'fein'} onClick={() => setBrush('fein')} className={chip(brush === 'fein')}>
          Fein
        </button>
        <button type="button" aria-pressed={brush === 'grob'} onClick={() => setBrush('grob')} className={chip(brush === 'grob')}>
          Grob
        </button>
        <button type="button" onClick={undo} disabled={!steps} className="min-h-11 rounded-full border border-border px-4 font-medium active:bg-surface-2 disabled:opacity-40">
          Rückgängig
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          Das Bild konnte ich nicht speichern. Deine Striche sind noch da – tipp noch einmal auf „Fertig“.
        </p>
      )}
      <div className="flex gap-3">
        <button type="button" onClick={onCancel} disabled={busy} className="min-h-12 rounded-full border border-border px-5 font-medium active:scale-[0.98] disabled:opacity-50">
          Abbrechen
        </button>
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy || !ready || !steps}
          className="min-h-12 flex-1 rounded-full bg-accent px-5 font-medium text-on-accent shadow-soft active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? 'Moment …' : 'Fertig'}
        </button>
      </div>
    </div>
  )
}
