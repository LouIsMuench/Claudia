import { useState } from 'react'
import type { Place } from '../../services/weather/openMeteo'
import { PlacePicker } from '../today/PlacePicker'
import { setHome, setUni } from '../today/useWeather'
import { useSetting } from './useSetting'
import { MaterialIcon, type SymbolName } from '../../ui/MaterialIcon'

type Fixed = 'home' | 'uni'

const ROWS: { kind: Fixed; icon: SymbolName; label: string; key: string; save: (p: Place) => Promise<unknown> }[] = [
  { kind: 'home', icon: 'home', label: 'Zuhause', key: 'location', save: setHome },
  { kind: 'uni', icon: 'school', label: 'Uni', key: 'uniPlace', save: setUni },
]

/** The two fixed places for the weather; a one-time place is chosen on "Heute" and not kept. */
export function PlaceSettings() {
  const home = useSetting<Place>('location')
  const uni = useSetting<Place>('uniPlace')
  const [editing, setEditing] = useState<Fixed>()
  const value = { home, uni }

  return (
    <ul className="flex flex-col gap-2">
      {ROWS.map((r) => (
        <li key={r.kind}>
          <div className="flex min-h-11 items-center justify-between gap-2">
            <span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MaterialIcon name={r.icon} className="size-5" />
                {r.label}
              </span>
              <span className="block text-sm text-muted">{value[r.kind]?.name ?? 'Noch nicht festgelegt'}</span>
            </span>
            <button
              type="button"
              onClick={() => setEditing(editing === r.kind ? undefined : r.kind)}
              className="min-h-11 shrink-0 rounded-full border border-border px-4 text-sm font-medium active:bg-surface-2"
            >
              {editing === r.kind ? 'Abbrechen' : value[r.kind] ? 'Ändern' : 'Festlegen'}
            </button>
          </div>
          {editing === r.kind && (
            <div className="pt-2">
              <PlacePicker
                onPick={async (p) => {
                  await r.save(p)
                  setEditing(undefined)
                }}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
