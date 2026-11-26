import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import { imagesRepo } from '../db/repositories'
import { CATEGORY_SLOT, type Slot } from '../types/domain'
import { SEEDS, seedItems } from './seedItems'

// Development only (dynamic import behind import.meta.env.DEV): adds the example wardrobe with drawn silhouettes.

const SHAPES: Partial<Record<Slot, string>> = {
  top: 'M130 70 L170 55 Q200 80 230 55 L270 70 L330 130 L290 165 L265 140 L265 340 L135 340 L135 140 L110 165 L70 130 Z',
  bottom: 'M135 50 L265 50 L285 350 L220 350 L200 140 L180 350 L115 350 Z',
  onepiece: 'M160 40 L240 40 L250 120 L320 350 L80 350 L150 120 Z',
  shoes: 'M60 240 Q60 190 110 190 L150 200 Q180 250 190 280 L60 280 Z M210 240 Q210 190 260 190 L300 200 Q330 250 340 280 L210 280 Z',
  accessory: 'M40 185 L360 185 L360 215 L40 215 Z M175 170 L225 170 L225 230 L175 230 Z',
  outerwear: 'M140 50 L260 50 L320 110 L330 360 L215 360 L200 120 L185 360 L70 360 L80 110 Z',
}

async function silhouette(slot: Slot, hex: string): Promise<Blob> {
  const canvas = new OffscreenCanvas(400, 400)
  const ctx = canvas.getContext('2d')!
  const path = new Path2D(SHAPES[slot] ?? SHAPES.top)
  ctx.fillStyle = hex
  ctx.fill(path)
  ctx.strokeStyle = 'rgb(0 0 0 / 0.25)'
  ctx.lineWidth = 3
  ctx.stroke(path)
  return canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })
}

export default function DevSeed() {
  const count = useLiveQuery(() => db.items.where('id').startsWith('seed-').count())
  const [busy, setBusy] = useState(false)

  const add = async () => {
    setBusy(true)
    const imageIds = new Map<string, string>()
    for (const [key, category, hex] of SEEDS) imageIds.set(key, await imagesRepo(db).put(await silhouette(CATEGORY_SLOT[category], hex)))
    await db.items.bulkPut(seedItems(Date.now(), (key) => imageIds.get(key)!))
    setBusy(false)
  }

  const remove = async () => {
    const seeds = await db.items.where('id').startsWith('seed-').toArray()
    await db.images.bulkDelete(seeds.map((i) => i.thumbnailId))
    await db.items.bulkDelete(seeds.map((i) => i.id))
  }

  return (
    <section className="mx-4 mt-4 rounded-card border border-dashed border-border p-4">
      <h2 className="text-sm font-medium text-muted">Entwicklung</h2>
      <p className="mt-1 text-sm text-muted">Beispielschrank mit {SEEDS.length} Teilen (gezeichnete Umrisse). Deine eigenen Teile bleiben unberührt.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={busy || !!count} onClick={() => void add()} className="min-h-11 rounded-full border border-border px-4 text-sm disabled:opacity-50">
          {count ? `${count} Beispielteile geladen` : busy ? 'Lädt …' : 'Beispielschrank laden'}
        </button>
        {!!count && (
          <button type="button" onClick={() => void remove()} className="min-h-11 rounded-full border border-border px-4 text-sm">
            Beispielteile entfernen
          </button>
        )}
      </div>
    </section>
  )
}
