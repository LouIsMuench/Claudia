// Glue between the chat page and Claudia: reads everything from the db, asks, stores both messages.
import { db } from '../../db/db'
import { chatRepo, imagesRepo, settingsRepo } from '../../db/repositories'
import { learnPreferences } from '../../engine/preferences'
import type { Weather } from '../../engine/types'
import { OfflineError } from '../../lib/errors'
import { jpegDataUrl, resizePhoto } from '../../pipeline/images'
import { listModels } from '../../services/openrouter/client'
import { addCost } from '../../services/openrouter/costs'
import { getApiKey, getModels } from '../../services/openrouter/settings'
import type { ColorProfile, Id } from '../../types/domain'
import { sanitizeNotes } from '../memory/notes'
import { sanitizeBody } from '../body/body'
import { sanitizeStyle } from '../style/style'
import { NOT_WORN_DAYS_DEFAULT } from '../wardrobe/WardrobePage'
import { engineSettings } from '../profile/profile'
import { everydayItems, reservedItemIds } from '../../engine/reserve'
import { localDay } from '../../lib/format'
import { tripState } from '../trips/tripState'
import { askClaudia, HISTORY_MESSAGES } from './claudia'
import { latestNewPiece, newPieceFacts, photographNewPiece } from './newPiece'
import { buildChatContext } from './context'
import { NO_TRENDS, searchTrends } from './trends'

/** An error she can fix in the settings; the chat shows a link there. */
export class SettingsError extends Error {}
export class NoKeyError extends SettingsError {}

/** What she photographed: a piece she might buy (shop-check) or a look she likes (inspo, Phase 8.7). */
export type ChatPhoto = { file: File; kind: 'piece' | 'inspo' }

const NO_VISION =
  'Für Inspo-Fotos brauche ich ein Chat-Modell, das Bilder sehen kann. Wähl unter Einstellungen → KI-Modelle eins mit Bild-Input, zum Beispiel das Standardmodell.'

/** The resized inspo photo, stored for the message, and the same photo as data: URL for the chat model. */
async function prepareInspo(file: File, model: string) {
  const info = (await listModels().catch(() => [])).find((m) => m.id === model)
  if (info && !info.vision) throw new SettingsError(NO_VISION)
  const photo = await resizePhoto(file).catch(() => {
    throw new Error('Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
  })
  return { imageId: await imagesRepo(db).put(photo), dataUrl: await jpegDataUrl(photo, 1600) }
}

const OFFLINE = 'Du bist gerade offline. Frag mich noch einmal, sobald du wieder Netz hast.'

/**
 * Stores the question, asks Claudia and stores her answer. On failure the question is taken back out again.
 * With a photo the piece is cut out and recognised first (shop-check in the chat); follow-up questions keep talking about it.
 */
export async function ask(
  question: string,
  occasion: Id | undefined,
  weather: Weather | undefined,
  photo?: ChatPhoto,
  onStep: (text: string) => void = () => {},
  { trends = false }: { trends?: boolean } = {},
): Promise<void> {
  const key = await getApiKey()
  if (!key) throw new NoKeyError('Damit ich antworten kann, brauche ich deinen API-Key. Trag ihn unter Mehr → Einstellungen ein.')
  if (!navigator.onLine) throw new OfflineError(OFFLINE)

  const [history, items, occasions, wearLogs, feedback, { chat: model }, profile, profileInChat, rawNotes, tuning, rawBody, bodyInChat, rawStyle] = await Promise.all([
    chatRepo(db).list(),
    db.items.toArray(),
    settingsRepo(db).occasions(),
    db.wearLogs.toArray(),
    db.feedback.toArray(),
    getModels(),
    settingsRepo(db).get<ColorProfile>('profile'),
    settingsRepo(db).get<boolean>('profileInChat'),
    settingsRepo(db).get<unknown>('claudiaNotes'),
    settingsRepo(db).get<unknown>('tuning'),
    settingsRepo(db).get<unknown>('body'),
    settingsRepo(db).get<boolean>('bodyInChat'),
    settingsRepo(db).get<unknown>('styleProfile'),
  ])
  const now = Date.now()
  // every call OpenRouter bills gets counted the moment it reports a cost, even if the answer is unusable
  const onCost = (usd: number) => addCost(db, usd, Date.now())
  const notes = sanitizeNotes(rawNotes)
  const shot = photo?.kind === 'piece' ? await photographNewPiece(photo.file, onStep, now) : undefined
  const inspo = photo?.kind === 'inspo' ? await prepareInspo(photo.file, model) : undefined
  if (trends) onStep('Ich schaue, was gerade angesagt ist …')
  const found = trends ? await searchTrends(key, model, now, onCost) : undefined
  if (found && !found.found) throw new Error(NO_TRENDS)
  onStep(inspo ? 'Claudia schaut sich den Look an …' : 'Claudia überlegt …')
  const questionId = await chatRepo(db).add({
    createdAt: now,
    role: 'user',
    text: question,
    ...(shot ? { newPiece: shot } : {}),
    ...(inspo ? { inspoImageId: inspo.imageId } : {}),
  })
  try {
    // an inspo is about a whole look: an earlier shop piece would only distract
    const piece = shot ?? (inspo ? undefined : latestNewPiece(history.slice(-HISTORY_MESSAGES)))
    const [engine, { trips, plans }] = await Promise.all([engineSettings(db), tripState(db)])
    const newPiece = piece && newPieceFacts(everydayItems(items, trips, plans, localDay(now)), piece, { now, longUnwornDays: NOT_WORN_DAYS_DEFAULT, ...engine })
    const context = buildChatContext({
      items,
      occasions,
      wearLogs,
      prefs: learnPreferences(feedback),
      weather,
      occasion,
      profile: profileInChat !== false ? profile : undefined,
      body: bodyInChat !== false ? sanitizeBody(rawBody, new Date(now).getFullYear()) : undefined,
      style: sanitizeStyle(rawStyle),
      notes,
      tuning,
      newPiece,
      reserved: reservedItemIds(trips, plans, localDay(now)),
      trips,
      plans,
      now,
    })
    const answer = await askClaudia(key, model, { context, history, question, items: piece ? [...items, piece] : items, notes, inspoImage: inspo?.dataUrl, trends: found?.summary, onCost })
    await chatRepo(db).add({
      createdAt: Date.now(),
      role: 'claudia',
      text: answer.text,
      outfits: answer.outfits,
      ...(answer.changes.length ? { changes: answer.changes } : {}),
      ...(answer.searches.length ? { searches: answer.searches } : {}),
      ...(found?.sources.length ? { sources: found.sources } : {}),
    })
  } catch (e) {
    await chatRepo(db).remove(questionId)
    throw e instanceof OfflineError ? new OfflineError(OFFLINE) : e
  }
}
