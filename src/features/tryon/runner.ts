import { useSyncExternalStore } from 'react'
import { db } from '../../db/db'
import { imagesRepo, outfitKey } from '../../db/repositories'
import { BlockedError, OfflineError } from '../../lib/errors'
import { jpegDataUrl } from '../../pipeline/images'
import { generateImage } from '../../services/openrouter/client'
import { addCost } from '../../services/openrouter/costs'
import { getApiKey, getModels } from '../../services/openrouter/settings'
import type { Id, Item, Outfit, OutfitItems } from '../../types/domain'
import { sanitizeNotes } from '../memory/notes'
import { sanitizeBody } from '../body/body'
import { avatarId, avatarRepo } from './avatar'
import { attachTryOn, tryOnPieces, tryOnPrompt } from './tryOn'

// Generations live here, not in a component: leaving the page neither cancels them nor loses the (paid) image.
// shortcut: whether a client-side abort/timeout is billed upstream is not documented; the counter only sees completed images.
// shortcut: closing the app mid-generation loses the result (OpenRouter may still bill it); a persistent job would need the queue.

const TIMEOUT_MS = 3 * 60_000

export type RunState = { status: 'running'; startedAt: number } | { status: 'error'; message: string }

const runs = new Map<string, RunState & { controller?: AbortController }>()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const runKey = (items: OutfitItems, avatar: Id) => `${outfitKey(items)}#${avatar}`

export function useRun(key: string | undefined): RunState | undefined {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => (key ? runs.get(key) : undefined),
  )
}

export function cancelRun(key: string) {
  runs.get(key)?.controller?.abort(new DOMException('cancelled', 'AbortError'))
}

export function clearRunError(key: string) {
  if (runs.get(key)?.status === 'error') {
    runs.delete(key)
    emit()
  }
}

function message(e: unknown): string {
  if (e instanceof DOMException && e.name === 'TimeoutError')
    return 'Das Bild hat zu lange gedauert (über 3 Minuten), ich habe abgebrochen. Versuch es gleich noch einmal oder wähle in den Einstellungen ein anderes Modell.'
  if (e instanceof OfflineError) return 'Du bist gerade offline. Für die Anprobe brauche ich Netz – versuch es gleich noch einmal.'
  return e instanceof Error && e.message ? e.message : 'Da ist etwas schiefgegangen. Versuch es noch einmal.'
}

/** Starts a try-on for these pieces with the current avatar; a second start for the same outfit is ignored. */
export async function startRun(items: OutfitItems, byId: ReadonlyMap<Id, Item>, source: Outfit['source']) {
  const avatar = await avatarRepo(db).get()
  if (!avatar) throw new BlockedError('Lege zuerst deinen Avatar an.')
  const key = runKey(items, avatarId(avatar))
  if (runs.get(key)?.status === 'running') return
  const controller = new AbortController()
  runs.set(key, { status: 'running', startedAt: Date.now(), controller })
  emit()
  try {
    const apiKey = await getApiKey()
    if (!apiKey) throw new Error('Für die Anprobe brauche ich deinen API-Key. Trag ihn unter Mehr → Einstellungen ein.')
    const pieces = tryOnPieces(items, byId)
    const blobs = await Promise.all([
      ...(avatar.kind === 'photo' ? [imagesRepo(db).get(avatar.imageId)] : []),
      ...pieces.map((p) => imagesRepo(db).get(p.item.photoCutoutId)),
    ])
    if (blobs.some((b) => !b)) throw new Error('Ein Bild fehlt. Lege deinen Avatar oder das Teil bitte neu an.')
    const references = await Promise.all(blobs.map((b) => jpegDataUrl(b!, 1024)))
    const { image: model } = await getModels()
    const { blob, cost } = await generateImage(apiKey, {
      model,
      prompt: tryOnPrompt(
        avatar.kind,
        pieces.map((p) => p.label),
        sanitizeNotes((await db.settings.get('claudiaNotes'))?.value),
        // her measurements make the figure hers; the chat switch does not apply here, the image is the point
        sanitizeBody((await db.settings.get('body'))?.value, new Date().getFullYear()),
      ),
      references,
      aspectRatio: '2:3',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]),
      onCost: (usd) => addCost(db, usd, Date.now()),
    })
    const now = Date.now()
    await attachTryOn(db, items, source, blob, { model, avatarId: avatarId(avatar), createdAt: now, cost: cost ?? 0 })
    runs.delete(key)
  } catch (e) {
    // controller only fires on "Abbrechen" (the timeout is a separate signal): no error to show
    if (controller.signal.aborted) runs.delete(key)
    else runs.set(key, { status: 'error', message: message(e) })
  }
  emit()
}
