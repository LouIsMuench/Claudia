import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { Page } from '../../ui/Page'
import { useSetting } from '../settings/useSetting'
import { sanitizeStyle, saveStyle, WORDS_MAX } from './style'
import { StyleChooser } from './StyleChooser'

const EMPTY = { likes: [], avoid: [] }

/** "Mein Stil": what she likes, what she never wears, a sentence in her own words. Claudia uses it in the chat. */
export function StylePage() {
  const raw = useSetting<unknown>('styleProfile')
  const [confirmDelete, setConfirmDelete] = useState(false)
  if (raw === undefined) return null
  const style = sanitizeStyle(raw)

  return (
    <Page title="Mein Stil" back="/mehr">
      <p className="mx-4 mb-4 text-sm text-muted">Danach richtet sich Claudia im Chat. Was du nie trägst, schlägt sie dir nicht vor.</p>
      <div className="mx-4">
        <StyleChooser value={style ?? EMPTY} onChange={(next) => void saveStyle(next, style)} />
        <label className="mt-5 block text-sm font-medium text-muted">
          In deinen Worten (freiwillig)
          <textarea
            key={style?.words ?? ''}
            defaultValue={style?.words ?? ''}
            maxLength={WORDS_MAX}
            rows={3}
            placeholder="z. B. schlicht und gemütlich, gern mit einem Farbklecks"
            onBlur={(e) => e.target.value.trim() !== (style?.words ?? '') && void saveStyle({ words: e.target.value }, style)}
            className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-base text-text"
          />
        </label>
      </div>

      <Link to="/mehr/figur" className="mx-4 mt-4 flex min-h-11 items-center text-sm font-medium text-accent">
        Auch Figur & Maße angeben – für Tipps zu Schnitten
      </Link>

      {style && (
        <button
          type="button"
          onClick={() => {
            if (!confirmDelete) return setConfirmDelete(true)
            void db.settings.delete('styleProfile')
            setConfirmDelete(false)
          }}
          className="mx-4 mt-4 min-h-12 w-[calc(100%-2rem)] rounded-full font-medium text-accent active:bg-surface-2"
        >
          {confirmDelete ? 'Wirklich löschen? Nochmal tippen' : 'Stil löschen'}
        </button>
      )}
    </Page>
  )
}
