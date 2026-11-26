// Shop-check inside the chat: a photographed piece becomes a temporary item Claudia can talk about.
import { db } from '../../db/db'
import { imagesRepo } from '../../db/repositories'
import { nearDuplicates } from '../../engine/duplicates'
import { piecesOf } from '../../engine/factors'
import { outfitsWith } from '../../engine/recommend'
import type { EngineContext } from '../../engine/types'
import { newId } from '../../lib/id'
import { addToWardrobe, classifyPhoto } from '../../pipeline/appQueue'
import { resizePhoto } from '../../pipeline/images'
import type { ChatMessage, Id, Item } from '../../types/domain'
import { similarItems } from '../shopcheck/assess'

/** Same prefix for every shop piece, so the chat can tell it apart from wardrobe items. */
export const NEW_PIECE_PREFIX = 'neu-'
export const isNewPiece = (id: Id) => id.startsWith(NEW_PIECE_PREFIX)

/**
 * Recognises the piece straight from the photo (no cutting out for a mere assessment). The resized photo is kept with
 * the message, for the history and for "Gekauft"; nothing goes into the wardrobe until then.
 */
export async function photographNewPiece(file: File, onStep: (text: string) => void, now: number): Promise<Item> {
  onStep('Ich schaue mir das Foto an …')
  const photo = await resizePhoto(file).catch(() => {
    throw new Error('Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
  })
  onStep('Ich erkenne das Teil …')
  const { draft } = await classifyPhoto(photo)
  const thumbnailId = await imagesRepo(db).put(photo)
  return {
    ...draft,
    id: `${NEW_PIECE_PREFIX}${newId()}`,
    createdAt: now,
    updatedAt: now,
    photoOriginalId: thumbnailId,
    photoCutoutId: thumbnailId,
    thumbnailId,
    favorite: false,
    status: 'active',
    wearCount: 0,
    userEdited: false,
  }
}

const EXAMPLES = 3

/** What the engine says about the piece: good outfits (as for the shop-check page), the best few, near duplicates and similar pieces she owns. */
export function newPieceFacts(items: Item[], piece: Item, ctx: EngineContext) {
  const duplicates = nearDuplicates(piece, items).map((i) => i.id)
  const outfits = outfitsWith(
    items.filter((i) => i.status === 'active'),
    piece,
    ctx,
  )
  return {
    item: piece,
    outfitCount: outfits.length,
    examples: outfits.slice(0, EXAMPLES).map((s) => [...piecesOf(s.pieces), ...(s.pieces.belt ? [s.pieces.belt] : [])].map((i) => i.id)),
    similar: similarItems(items, piece)
      .map((i) => i.id)
      .filter((id) => !duplicates.includes(id)),
    duplicates,
  }
}

/** The piece the conversation is about: the newest one among the messages Claudia still remembers. */
export const latestNewPiece = (recent: ChatMessage[]) => recent.toReversed().find((m) => m.newPiece)?.newPiece

/** "Gekauft": the photo goes through the normal wardrobe pipeline (cut out, recognised, reviewed); the chat keeps its copy. */
export async function buyNewPiece(messageId: Id): Promise<void> {
  const message = await db.chat.get(messageId)
  const photo = message?.newPiece && (await imagesRepo(db).get(message.newPiece.thumbnailId))
  if (!message || !photo || message.pieceAdded) return
  await addToWardrobe(photo)
  await db.chat.update(messageId, { pieceAdded: true })
}
