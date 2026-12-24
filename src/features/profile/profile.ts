import type { ClaudiaDB } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import type { EngineContext } from '../../engine/types'
import { COLOR_TYPES, type ColorProfile } from '../../types/domain'
import { HISTORY } from '../../engine/weights'

/** Everything the engine takes from the settings: colour type (if on), her adjustments and the "lange nicht getragen" threshold. */
export async function engineSettings(db: ClaudiaDB): Promise<Pick<EngineContext, 'profile' | 'tuning' | 'longUnwornDays'>> {
  const repo = settingsRepo(db)
  const [profile, on, tuning, days] = await Promise.all([
    repo.get<ColorProfile>('profile'),
    repo.get<boolean>('profileInEngine'),
    repo.get<unknown>('tuning'),
    repo.get<unknown>('notWornDays'),
  ])
  // a profile from an old or foreign backup must not break the stack
  const valid = profile && COLOR_TYPES.includes(profile.colorType)
  return {
    profile: valid && on !== false ? { colorType: profile.colorType } : undefined,
    tuning,
    // storage is not trusted: a 0 would make every piece "long unworn" and fill the declutter pile with her whole wardrobe
    longUnwornDays: typeof days === 'number' && days >= 1 ? days : HISTORY.longUnwornDays,
  }
}
