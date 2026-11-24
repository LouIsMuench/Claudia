import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'

/** Live value of a settings entry; `undefined` while loading, `null` if not set. */
export function useSetting<T>(key: string): T | null | undefined {
  return useLiveQuery(async () => ((await db.settings.get(key))?.value as T | undefined) ?? null, [key])
}
