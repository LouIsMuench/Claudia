import { useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { HISTORY } from '../../engine/weights'
import { useSetting } from './useSetting'

/** sensible range for the threshold; below a week nothing would ever count as "lange nicht getragen" */
const NOT_WORN_RANGE = { min: 7, max: 365 } as const

/** SPEC 0: the threshold existed in the data model and the engine, but she could not change it anywhere. */
export function NotWornSetting() {
  const days = useSetting<number>('notWornDays')
  const [error, setError] = useState(false)
  if (days === undefined) return null
  const value = days ?? HISTORY.longUnwornDays
  return (
    <label className="block">
      <span className="text-sm text-muted">
        Ab wie vielen Tagen zählt ein Teil als „lange nicht getragen“? Claudia schlägt solche Teile dann öfter vor, und der Schrank kann danach filtern.
      </span>
      <input
        key={value}
        type="number"
        inputMode="numeric"
        defaultValue={value}
        aria-label="Tage, ab denen ein Teil lange nicht getragen ist"
        onBlur={(e) => {
          const n = Number(e.target.value)
          const ok = Number.isInteger(n) && n >= NOT_WORN_RANGE.min && n <= NOT_WORN_RANGE.max
          setError(!ok)
          if (ok && n !== value) void settingsRepo(db).set('notWornDays', n)
        }}
        className="mt-2 min-h-11 w-28 rounded-xl border border-border bg-surface px-3 text-base text-text"
      />
      {error && (
        <span className="mt-1 block text-xs text-red-700 dark:text-red-300">
          Bitte zwischen {NOT_WORN_RANGE.min} und {NOT_WORN_RANGE.max} Tagen.
        </span>
      )}
    </label>
  )
}
