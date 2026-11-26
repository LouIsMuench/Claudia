// Style profile (setting `styleProfile`): checked on every read, because storage and backups are not trusted.
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { AVOIDS, STYLES, type StyleProfile } from '../../types/domain'

export const WORDS_MAX = 200

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const pick = <T extends string>(allowed: readonly T[], v: unknown): T[] =>
  Array.isArray(v) ? allowed.filter((a) => v.includes(a)) : []

/** Keeps only known styles and no-gos and her words (trimmed, shortened); undefined if nothing is left. */
export function sanitizeStyle(raw: unknown): StyleProfile | undefined {
  if (!isObj(raw)) return undefined
  const words = typeof raw.words === 'string' ? raw.words.trim().slice(0, WORDS_MAX) : ''
  const style: StyleProfile = {
    likes: pick(STYLES, raw.likes),
    avoid: pick(AVOIDS, raw.avoid),
    ...(words ? { words } : {}),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  }
  return style.likes.length || style.avoid.length || style.words ? style : undefined
}

/** Saves the style profile, or removes it once nothing is chosen any more. */
export function saveStyle(patch: Partial<StyleProfile>, current: StyleProfile | undefined, now = Date.now()) {
  const next = sanitizeStyle({ likes: [], avoid: [], ...current, ...patch, updatedAt: now })
  return next ? settingsRepo(db).set('styleProfile', next) : db.settings.delete('styleProfile')
}
