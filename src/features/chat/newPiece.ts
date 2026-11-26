// Shop-check inside the chat: a photographed piece becomes a temporary item Claudia can talk about.
import { db } from '../../db/db'
import { imagesRepo } from '../../db/repositories'
import { piecesOf } from '../../engine/factors'
import { outfitsWith } from '../../engine/recommend'
import type { EngineContext } from '../../engine/types'
import { newId } from '../../lib/id'
import { classifyCutout, prepareCutout } from '../../pipeline/appQueue'
import { resizePhoto } from '../../pipeline/images'
import type { ChatMessage, Id, Item } from '../../types/domain'
import { similarItems } from '../shopcheck/assess'

/** Same prefix for every shop piece, so the chat can tell it apart from wardrobe items. */
export const NEW_PIECE_PREFIX = 'neu-'
export const isNewPiece = (id: Id) => id.startsWith(NEW_PIECE_PREFIX)

/**
 * Same pipeline as the shop-check page (cut out locally, then the classification call). Only the thumbnail is kept,
 * for the chat history; nothing goes into the wardrobe.
 */
export async function photographNewPiece(file: File, onStep: (text: string) => void, now: number): Promise<Item> {
  onStep('Ich schaue mir das Foto an …')
  const photo = await resizePhoto(file).catch(() => {
    throw new Error('Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
  })
  onStep('Ich stelle das Teil frei …')
  const { cutout, thumbnail } = await prepareCutout(photo)
  onStep('Ich erkenne das Teil …')
  const { draft } = await classifyCutout(cutout)
  const thumbnailId = await imagesRepo(db).put(thumbnail)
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

/** What the engine says about the piece: good outfits (as for the shop-check page), the best few, similar pieces she owns. */
export function newPieceFacts(items: Item[], piece: Item, ctx: EngineContext) {
  const outfits = outfitsWith(
    items.filter((i) => i.status === 'active'),
    piece,
    ctx,
  )
  return {
    item: piece,
    outfitCount: outfits.length,
    examples: outfits.slice(0, EXAMPLES).map((s) => [...piecesOf(s.pieces), ...(s.pieces.belt ? [s.pieces.belt] : [])].map((i) => i.id)),
    similar: similarItems(items, piece).map((i) => i.id),
  }
}

/** The piece the conversation is about: the newest one among the messages Claudia still remembers. */
export const latestNewPiece = (recent: ChatMessage[]) => recent.toReversed().find((m) => m.newPiece)?.newPiece
