import { useState, type FormEvent } from 'react'
import { queue } from '../../pipeline/appQueue'
import { ApiError } from '../../services/openrouter/client'
import { removeApiKey, saveApiKey } from '../../services/openrouter/settings'
import { formatNumber } from '../../lib/format'
import { useSetting } from './useSetting'

const btn = 'min-h-11 rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'

export function ApiKeyForm({ onSaved }: { onSaved?: () => void }) {
  const isSet = useSetting<boolean>('apiKeySet')
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string }>()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const key = value.trim()
    if (!key) return
    setBusy(true)
    setMessage(undefined)
    try {
      const info = await saveApiKey(key)
      setValue('')
      setEditing(false)
      const hint =
        info.limitRemaining === null
          ? ' Tipp: Setz bei OpenRouter noch ein Ausgabenlimit für den Key.'
          : ` Noch ${formatNumber(info.limitRemaining)} $ bis zum Limit.`
      setMessage({ ok: true, text: `Gespeichert.${hint}` })
      void queue.kick()
      onSaved?.()
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof ApiError || err instanceof Error ? err.message : 'Das hat nicht geklappt. Versuch es noch einmal.',
      })
    } finally {
      setBusy(false)
    }
  }

  if (isSet && !editing)
    return (
      <div>
        <p className="flex items-center gap-2 font-medium">
          <span className="size-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          API-Key ist gespeichert
        </p>
        {message && <p className="mt-1 text-sm text-muted">{message.text}</p>}
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setEditing(true)} className={`${btn} border border-border`}>
            Key ändern
          </button>
          <button type="button" onClick={() => void removeApiKey()} className={`${btn} border border-border text-red-700 dark:text-red-300`}>
            Entfernen
          </button>
        </div>
      </div>
    )

  return (
    <form onSubmit={(e) => void submit(e)}>
      <label htmlFor="api-key" className="font-medium">
        OpenRouter-API-Key
      </label>
      <p className="mt-1 text-sm text-muted">
        Damit erkenne ich deine Kleidung und kann mit dir reden. Den Key bekommst du auf{' '}
        <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer" className="text-accent underline">
          openrouter.ai
        </a>
        . Setz dort am besten gleich ein <strong>Ausgabenlimit</strong> (z. B. 5 $), dann kann nichts teuer werden.
      </p>
      <input
        id="api-key"
        type="password"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="sk-or-…"
        className="mt-3 min-h-12 w-full rounded-xl border border-border bg-bg px-4"
      />
      <p className="mt-1 text-xs text-muted">Der Key wird verschlüsselt nur auf diesem Handy gespeichert und nie mitgesichert.</p>
      {message && (
        <p role="alert" className={`mt-2 text-sm ${message.ok ? 'text-muted' : 'text-red-700 dark:text-red-300'}`}>
          {message.text}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy || !value.trim()} className={`${btn} bg-accent text-on-accent`}>
          {busy ? 'Prüfe …' : 'Speichern'}
        </button>
        {editing && (
          <button type="button" onClick={() => setEditing(false)} className={`${btn} border border-border`}>
            Abbrechen
          </button>
        )}
      </div>
    </form>
  )
}
