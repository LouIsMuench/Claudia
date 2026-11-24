import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { secretStore } from '../../platform'
import { DEFAULT_MODELS, type ModelSettings } from './defaults'
import { keyInfo } from './client'

const SECRET = 'openrouterApiKey'

/** Model IDs from the settings, falling back to the defaults. */
export async function getModels(): Promise<ModelSettings> {
  return { ...DEFAULT_MODELS, ...(await settingsRepo(db).get<Partial<ModelSettings>>('models')) }
}

export const getApiKey = () => secretStore.get(SECRET)

/** Validates the key with OpenRouter, then stores it encrypted. 'apiKeySet' is a plain flag for the UI. */
export async function saveApiKey(key: string) {
  const info = await keyInfo(key)
  await secretStore.set(SECRET, key)
  await settingsRepo(db).set('apiKeySet', true)
  await settingsRepo(db).set('onboarded', true)
  return info
}

export async function removeApiKey() {
  await secretStore.remove(SECRET)
  await settingsRepo(db).set('apiKeySet', false)
}
