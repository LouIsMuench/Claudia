import { useEffect, useState } from 'react'
import { locationSource } from '../../platform'
import { searchPlaces, type Place } from '../../services/weather/openMeteo'
import { MaterialIcon } from '../../ui/MaterialIcon'

/** City search (Open-Meteo geocoding) plus "use my location". Hands the chosen place to `onPick`. */
export function PlacePicker({ onPick, placeholder = 'Stadt suchen, z. B. Leipzig' }: { onPick: (place: Place) => Promise<unknown> | void; placeholder?: string }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [message, setMessage] = useState<string>()

  useEffect(() => {
    if (query.trim().length < 2) return
    const t = setTimeout(() => {
      searchPlaces(query)
        .then((r) => {
          setResults(r)
          setMessage(r.length ? undefined : 'Keinen Ort gefunden. Prüf die Schreibweise.')
        })
        .catch((e: unknown) => setMessage(e instanceof Error ? e.message : String(e)))
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  const choose = async (p: Place) => {
    await onPick(p)
  }

  const locate = async () => {
    setMessage(undefined)
    try {
      const pos = await locationSource.current()
      await choose({ name: 'Mein Standort', region: '', ...pos })
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label="Stadt suchen"
        className="min-h-12 rounded-full border border-border bg-bg px-5 outline-none focus:border-accent"
      />
      {query.trim().length >= 2 && results.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-border">
          {results.map((p) => (
            <li key={`${p.lat},${p.lon}`} className="border-b border-border last:border-b-0">
              <button type="button" onClick={() => void choose(p)} className="min-h-12 w-full px-4 py-2 text-left active:bg-surface-2">
                <span className="font-medium">{p.name}</span>
                {p.region && <span className="block text-sm text-muted">{p.region}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => void locate()}
        className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full border border-border px-5 font-medium active:bg-surface-2"
      >
        <MaterialIcon name="location_on" className="size-5" /> Meinen Standort verwenden
      </button>
      {message && <p className="text-sm text-muted">{message}</p>}
    </div>
  )
}
