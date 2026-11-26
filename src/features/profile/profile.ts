import type { ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import type { ColorProfile } from '../../types/domain'

/** Her colour type for the engine, or undefined when there is none or she switched it off for suggestions. */
export async function engineProfile(db: ClaudiaDB): Promise<{ colorType: ColorProfile['colorType'] } | undefined> {
  const repo = settingsRepo(db)
  const [profile, on] = await Promise.all([repo.get<ColorProfile>('profile'), repo.get<boolean>('profileInEngine')])
  return profile && on !== false ? { colorType: profile.colorType } : undefined
}
