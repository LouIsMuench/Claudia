import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { listModels, type ModelInfo } from '../../services/openrouter/client'
import { monthKey, type MonthCost } from '../../services/openrouter/costs'
import { DEFAULT_MODELS, type ModelRole, type ModelSettings } from '../../services/openrouter/defaults'
import { formatNumber } from '../../lib/format'
import { useSetting } from './useSetting'

const ROLES: { role: ModelRole; label: string; fits: (m: ModelInfo) => boolean }[] = [
  { role: 'classify', label: 'Kleidung erkennen', fits: (m) => m.vision && m.structured },
  { role: 'chat', label: 'Chat mit Claudia', fits: (m) => m.structured },
  { role: 'image', label: 'Anprobe-Bilder', fits: (m) => m.imageOutput },
]

/** Rough cost of one classification: ~1500 input tokens incl. the image, ~400 output tokens. */
const classifyCents = (m: ModelInfo) => (m.promptPrice * 1500 + m.completionPrice * 400) * 100

export function ModelSettings() {
  const saved = useSetting<Partial<ModelSettings>>('models')
  const costs = useSetting<MonthCost>('costs')
  const [models, setModels] = useState<ModelInfo[]>()
  const [thisMonth] = useState(() => monthKey(Date.now()))

  useEffect(() => {
    listModels().then(setModels, () => setModels([]))
  }, [])

  if (saved === undefined) return null
  const current: ModelSettings = { ...DEFAULT_MODELS, ...saved }

  function save(role: ModelRole, id: string) {
    const value = id.trim() || DEFAULT_MODELS[role]
    void settingsRepo(db).set('models', { ...saved, [role]: value })
  }

  return (
    <div className="space-y-4">
      {models?.length === 0 && <p className="text-sm text-muted">Die Modellliste lädt nur mit Internet. Du kannst die IDs trotzdem eintippen.</p>}
      {ROLES.map(({ role, label, fits }) => {
        const info = models?.find((m) => m.id === current[role])
        return (
          <div key={role}>
            <label htmlFor={`model-${role}`} className="text-sm font-medium">
              {label}
            </label>
            <input
              id={`model-${role}`}
              key={current[role]}
              list={`models-${role}`}
              defaultValue={current[role]}
              onBlur={(e) => save(role, e.target.value)}
              spellCheck={false}
              className="mt-1 min-h-12 w-full rounded-xl border border-border bg-bg px-4 text-sm"
            />
            <datalist id={`models-${role}`}>
              {models?.filter(fits).map((m) => <option key={m.id} value={m.id} label={m.name} />)}
            </datalist>
            <p className="mt-1 text-xs text-muted">
              {models && !info && 'Dieses Modell finde ich in der Liste nicht. '}
              {info && role === 'classify' && `≈ ${formatNumber(classifyCents(info))} Cent pro Teil. `}
              {current[role] !== DEFAULT_MODELS[role] && (
                <button type="button" className="min-h-11 text-accent underline" onClick={() => save(role, '')}>
                  Standard wiederherstellen
                </button>
              )}
            </p>
          </div>
        )
      })}
      <p className="text-sm text-muted">
        Kosten diesen Monat: {formatNumber((costs?.month === thisMonth ? costs.usd : 0) * 100)} Cent
      </p>
    </div>
  )
}
