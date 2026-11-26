import type { ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import type { EngineContext } from '../../engine/types'
import type { ColorProfile } from '../../types/domain'

/** Her colour type (only when switched on for suggestions) and her adjustments (setting `tuning`) for the engine. */
export async function engineSettings(db: ClaudiaDB): Promise<Pick<EngineContext, 'profile' | 'tuning'>> {
  const repo = settingsRepo(db)
  const [profile, on, tuning] = await Promise.all([repo.get<ColorProfile>('profile'), repo.get<boolean>('profileInEngine'), repo.get<unknown>('tuning')])
  return { profile: profile && on !== false ? { colorType: profile.colorType } : undefined, tuning }
}
