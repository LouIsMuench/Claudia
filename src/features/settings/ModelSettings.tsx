import { useEffect, useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { formatNumber } from '../../lib/format'
import { listModels, type ModelInfo } from '../../services/openrouter/client'
import { monthKey, type MonthCost } from '../../services/openrouter/costs'
import { DEFAULT_MODELS, type ModelRole, type ModelSettings as Models } from '../../services/openrouter/defaults'
import { Chip } from '../../ui/Chip'
import { chatCents, classifyCents, myModelIds, ROLES, searchModels } from './models'
import { useSetting } from './useSetting'
import { MaterialIcon } from '../../ui/MaterialIcon'

function priceHint(m: ModelInfo | undefined) {
  if (!m) return undefined
  const parts = []
  if (ROLES[0]!.fits(m)) parts.push(`Erkennen ≈ ${formatNumber(classifyCents(m))} Cent/Teil`)
  if (ROLES[1]!.fits(m)) parts.push(`Chat ≈ ${formatNumber(chatCents(m))} Cent/Frage`)
  if (m.imageOutput) parts.push('Preis pro Bild steht vor jeder Anprobe')
  return parts.join(' · ')
}

export function ModelSettings() {
  const saved = useSetting<Partial<Models>>('models')
  const added = useSetting<string[]>('myModels')
  const costs = useSetting<MonthCost>('costs')
  const [models, setModels] = useState<ModelInfo[]>()
  const [query, setQuery] = useState('')
  const [thisMonth] = useState(() => monthKey(Date.now()))

  useEffect(() => {
    listModels().then(setModels, () => setModels([]))
  }, [])

  if (saved === undefined || added === undefined) return null
  const current: Models = { ...DEFAULT_MODELS, ...saved }
  const mine = myModelIds(current, added ?? [])
  const info = (id: string) => models?.find((m) => m.id === id)

  const assign = async (role: ModelRole, id: string) => {
    // the model it replaces stays in her list, so switching back is one tap
    await settingsRepo(db).set('myModels', [...new Set([...(added ?? []), current[role]])])
    await settingsRepo(db).set('models', { ...saved, [role]: id })
  }
  const add = (id: string) => {
    void settingsRepo(db).set('myModels', [...new Set([...(added ?? []), id])])
    setQuery('')
  }
  const remove = (id: string) => void settingsRepo(db).set('myModels', (added ?? []).filter((x) => x !== id))
  const results = models ? searchModels(models, query).filter((m) => !mine.includes(m.id)) : []

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Tippe bei einem Modell an, wofür ich es nehmen soll. Jede Aufgabe hat genau ein Modell.</p>
      <ul className="space-y-3">
        {mine.map((id) => {
          const m = info(id)
          const inUse = ROLES.filter((r) => current[r.role] === id)
          return (
            <li key={id} className="rounded-xl border border-border p-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{m?.name ?? id}</p>
                  <p className="truncate text-xs text-muted">{id}</p>
                </div>
                {!inUse.length && (
                  <button type="button" aria-label={`${m?.name ?? id} entfernen`} onClick={() => remove(id)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted active:bg-surface-2">
                    <MaterialIcon name="close" />
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {ROLES.filter((r) => !m || r.fits(m) || current[r.role] === id).map((r) => (
                  <Chip key={r.role} selected={current[r.role] === id} onClick={() => void assign(r.role, id)}>
                    {current[r.role] === id && <MaterialIcon name="check" className="size-4" />}
                    {r.label}
                  </Chip>
                ))}
              </div>
              {m ? (
                <p className="mt-2 text-xs text-muted">{priceHint(m)}</p>
              ) : (
                models && <p className="mt-2 text-xs text-muted">Dieses Modell finde ich bei OpenRouter gerade nicht.</p>
              )}
            </li>
          )
        })}
      </ul>

      <div>
        <label htmlFor="model-search" className="text-sm font-medium">
          Modell hinzufügen
        </label>
        <input
          id="model-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="z. B. gemini, claude, gpt …"
          spellCheck={false}
          disabled={!models?.length}
          className="mt-1 min-h-12 w-full rounded-xl border border-border bg-bg px-4 text-sm disabled:opacity-50"
        />
        {models?.length === 0 && <p className="mt-1 text-xs text-muted">Die Modellsuche braucht Internet.</p>}
        {query.trim() && models && !results.length && <p className="mt-2 text-sm text-muted">Nichts gefunden, das Kleidung erkennen, chatten oder Bilder machen kann.</p>}
        <ul className="mt-2 divide-y divide-border">
          {results.map((m) => (
            <li key={m.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{m.name}</p>
                <p className="text-xs text-muted">
                  {ROLES.filter((r) => r.fits(m))
                    .map((r) => r.label)
                    .join(' · ')}
                </p>
              </div>
              <button type="button" onClick={() => add(m.id)} className="min-h-11 shrink-0 rounded-full border border-border px-4 text-sm font-medium active:bg-surface-2">
                Hinzufügen
              </button>
            </li>
          ))}
        </ul>
      </div>

      {ROLES.some((r) => current[r.role] !== DEFAULT_MODELS[r.role]) && (
        <button type="button" onClick={() => void settingsRepo(db).set('models', {})} className="min-h-11 text-sm text-accent underline">
          Alle Aufgaben auf Standard zurücksetzen
        </button>
      )}
      <p className="text-sm text-muted">Kosten diesen Monat: {formatNumber((costs?.month === thisMonth ? costs.usd : 0) * 100)} Cent</p>
    </div>
  )
}
