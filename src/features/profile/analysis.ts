// Colour type from the avatar photo (Phase 6.6): the model only names the features; the palette per type is local (engine/weights.ts).
import { db } from '../../db/db'
import { imagesRepo } from '../../db/repositories'
import { jpegDataUrl } from '../../pipeline/images'
import { chatJson } from '../../services/openrouter/client'
import { addCost } from '../../services/openrouter/costs'
import { getApiKey, getModels } from '../../services/openrouter/settings'
import { PROFILE_FIELDS, type ProfileFeatures } from '../../types/domain'

/** Strict schema built from the enums: every field required, nothing else. */
export const profileSchema = {
  type: 'object',
  additionalProperties: false,
  required: [...Object.keys(PROFILE_FIELDS), 'analysis'],
  properties: {
    ...Object.fromEntries(Object.entries(PROFILE_FIELDS).map(([k, values]) => [k, { type: 'string', enum: values }])),
    analysis: {
      type: 'string',
      description:
        'Ausführliche Farbanalyse auf Deutsch, Du-Form, 8–14 Sätze: Unterton und woran man ihn sieht, Helligkeit und Kontrast, Untertyp (z. B. heller oder tiefer Typ), ' +
        'ihre besten Farben mit konkreten Namen, gute Neutraltöne (Schwarz oder Braun, Reinweiß oder Creme), Metalle für Schmuck, wie kräftig oder gedämpft Farben und Muster sein dürfen, ' +
        'welche Farben eher nicht nah ans Gesicht sollten und wie sie die trotzdem tragen kann. Kein Urteil über Aussehen oder Figur.',
    },
  },
}

export const PROFILE_PROMPT = [
  'You help with personal colour analysis for a wardrobe app. The photo shows the user, as a close-up of the face or full body.',
  'Judge only colouring, from skin, hair and eyes: skin undertone, skin lightness, contrast between hair and skin, hair colour, eye colour,',
  'and the seasonal colour type that follows (spring: warm and light, summer: cool and soft, autumn: warm and muted, winter: cool and high contrast).',
  'Ignore clothing, make-up and lighting tints as far as possible. Say nothing about looks, body or attractiveness.',
  'Then write the detailed analysis in German as described in the schema; it is the colour advice a stylist friend would use.',
].join('\n')

export interface ProfileSuggestion {
  features: ProfileFeatures
  analysis: string
}

/** Validates the answer; any missing or unknown value means no suggestion at all. */
export function validateProfile(json: unknown): ProfileSuggestion {
  const obj = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : {}
  const out: Record<string, string> = {}
  for (const [k, values] of Object.entries(PROFILE_FIELDS)) {
    const v = obj[k]
    if (typeof v !== 'string' || !(values as readonly string[]).includes(v)) throw new Error('Ich konnte deinen Farbtyp nicht sicher erkennen. Trag ihn lieber selbst ein.')
    out[k] = v
  }
  const analysis = typeof obj.analysis === 'string' ? obj.analysis.trim().slice(0, 3000) : ''
  return { features: out as ProfileFeatures, analysis }
}

/** Loads the stored avatar photo for the analysis. */
export async function avatarPhoto(imageId: string): Promise<Blob> {
  const photo = await imagesRepo(db).get(imageId)
  if (!photo) throw new Error('Dein Avatar-Foto fehlt. Leg es unter Mehr → Anprobe-Avatar neu an oder nimm ein Nahfoto.')
  return photo
}

/** Sends one photo (close-up or avatar) once to OpenRouter (colour analysis model). Only on her explicit tap; nothing is stored. */
export async function analyzePhoto(photo: Blob): Promise<ProfileSuggestion> {
  const key = await getApiKey()
  if (!key) throw new Error('Dafür brauche ich deinen API-Key. Trag ihn unter Mehr → Einstellungen ein.')
  const { analyze: model } = await getModels()
  const { json, cost } = await chatJson(key, {
    model,
    schemaName: 'color_profile',
    schema: profileSchema,
    // a detailed text plus hidden thinking
    maxTokens: 4000,
    messages: [
      { role: 'system', content: PROFILE_PROMPT },
      {
        role: 'user',
        // 1600 px: in a full-body photo the face is small, and eyes and undertone need detail
        content: [
          { type: 'text', text: 'Bestimme die Farbmerkmale dieser Person.' },
          { type: 'image_url', image_url: { url: await jpegDataUrl(photo, 1600) } },
        ],
      },
    ],
  })
  if (cost) await addCost(db, cost, Date.now())
  return validateProfile(json)
}
