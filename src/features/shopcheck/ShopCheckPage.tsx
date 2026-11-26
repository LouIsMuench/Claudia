import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db } from '../../db/db'
import { nearDuplicates } from '../../engine/duplicates'
import { outfitsWith, type Suggestion } from '../../engine/recommend'
import { BlockedError, OfflineError } from '../../lib/errors'
import { CATEGORY_LABELS } from '../../lib/labels'
import { photoSource } from '../../platform'
import { addToWardrobe, classifyPhoto } from '../../pipeline/appQueue'
import type { Draft } from '../../pipeline/classification'
import { resizePhoto } from '../../pipeline/images'
import type { Item } from '../../types/domain'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { Cutout } from '../../ui/Cutout'
import { OutfitCard } from '../../ui/OutfitCard'
import { Page } from '../../ui/Page'
import { NOT_WORN_DAYS_DEFAULT } from '../wardrobe/WardrobePage'
import { engineSettings } from '../profile/profile'
import { everydayItems } from '../../engine/reserve'
import { localDay } from '../../lib/format'
import { tripState } from '../trips/tripState'
import { similarItems, verdict } from './assess'

const TOP_OUTFITS = 5

interface Result {
  photo: Blob
  /** object URL of the photo, used as the candidate's image id until it is bought */
  url: string
  draft: Draft
  aiRaw: unknown
  candidate: Item
  outfits: Suggestion[]
  similar: Item[]
  duplicates: Item[]
}

type State =
  | { step: 'idle' }
  | { step: 'working'; text: string }
  | { step: 'done'; result: Result }
  | { step: 'error'; text: string; settings?: boolean }

/** Recognises the piece straight from the photo (no cutting out for an assessment) and keeps it in memory: nothing is stored until "Gekauft". */
async function analyse(file: File, onStep: (text: string) => void): Promise<Result> {
  if (!navigator.onLine) throw new OfflineError()
  onStep('Foto wird vorbereitet …')
  const photo = await resizePhoto(file).catch(() => {
    throw new Error('Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
  })
  onStep('Ich schaue mir das Teil an …')
  const { draft, json } = await classifyPhoto(photo)
  const url = URL.createObjectURL(photo)
  const now = Date.now()
  const candidate: Item = {
    ...draft,
    id: 'shopcheck-candidate',
    createdAt: now,
    updatedAt: now,
    photoOriginalId: url,
    photoCutoutId: url,
    thumbnailId: url,
    favorite: false,
    status: 'active',
    wearCount: 0,
    userEdited: false,
  }
  const { trips, plans } = await tripState(db)
  const items = everydayItems((await db.items.toArray()).filter((i) => i.status === 'active'), trips, plans, localDay(now))
  const notWornDays = (await db.settings.get('notWornDays'))?.value
  const ctx = { now, longUnwornDays: typeof notWornDays === 'number' ? notWornDays : NOT_WORN_DAYS_DEFAULT, ...(await engineSettings(db)) }
  const outfits = outfitsWith(items, candidate, ctx)
  const duplicates = nearDuplicates(candidate, items)
  const similar = similarItems(items, candidate).filter((i) => !duplicates.includes(i))
  return { photo, url, draft, aiRaw: json, candidate, outfits, similar, duplicates }
}

export function ShopCheckPage() {
  const [state, setState] = useState<State>({ step: 'idle' })
  const navigate = useNavigate()
  const url = state.step === 'done' ? state.result.url : undefined
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const start = async (camera: boolean) => {
    const [file] = await photoSource.pick({ camera, multiple: false })
    if (!file) return
    try {
      const result = await analyse(file, (text) => setState({ step: 'working', text }))
      setState({ step: 'done', result })
    } catch (e) {
      setState(
        e instanceof OfflineError
          ? { step: 'error', text: 'Du bist gerade offline. Für den Shop-Check brauche ich Netz – versuch es gleich noch einmal.' }
          : e instanceof BlockedError
            ? { step: 'error', text: e.message, settings: true }
            : { step: 'error', text: e instanceof Error ? e.message : 'Da ist etwas schiefgegangen. Versuch es noch einmal.' },
      )
    }
  }

  const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'
  const pickButtons = (label: string) => (
    <div className="flex gap-3">
      <button type="button" onClick={() => void start(true)} className={`${btn} bg-accent text-on-accent shadow-soft`}>
        {label}
      </button>
      <button type="button" onClick={() => void start(false)} className={`${btn} border border-border bg-surface`}>
        Aus Galerie
      </button>
    </div>
  )

  if (state.step === 'working') {
    return (
      <Page title="Shop-Check" back="/mehr">
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center" aria-live="polite">
          <ClaudiaAvatar className="size-16 animate-pulse" />
          <p className="text-muted">{state.text}</p>
        </div>
      </Page>
    )
  }

  if (state.step !== 'done') {
    return (
      <Page title="Shop-Check" back="/mehr">
        <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <ClaudiaAvatar className="size-16" />
          <h2 className="text-xl font-semibold">Passt das zu meinem Schrank?</h2>
          <p className="max-w-xs text-muted">
            Fotografier ein Teil im Laden. Ich sage dir, wie viele gute Outfits du damit hättest und ob du schon Ähnliches hast. Gespeichert wird nur, wenn du es kaufst.
          </p>
        </div>
        {state.step === 'error' && (
          <div role="alert" className="mx-4 mb-4 rounded-card border border-border bg-surface p-3 text-sm">
            {state.text}
            {state.settings && (
              <Link to="/mehr/einstellungen" className="mt-2 block font-medium text-accent">
                Zu den Einstellungen
              </Link>
            )}
          </div>
        )}
        <div className="mx-4">{pickButtons('Foto aufnehmen')}</div>
      </Page>
    )
  }

  const r = state.result
  return (
    <Page title="Shop-Check" back="/mehr">
      <div className="flex flex-col gap-5 px-4 pb-8">
        <div className="flex items-center gap-4">
          <img src={r.url} alt={CATEGORY_LABELS[r.draft.category]} className="size-28 shrink-0 rounded-card object-cover" />
          <div>
            <p className="text-lg font-semibold">{CATEGORY_LABELS[r.draft.category]}</p>
            <p className="text-sm text-muted">{r.draft.colors.map((c) => c.name).join(', ')}</p>
          </div>
        </div>

        {r.duplicates.length > 0 && (
          <section className="rounded-card bg-surface p-3 shadow-soft">
            <h2 className="mb-2 font-semibold">Du hast schon fast das Gleiche</h2>
            <ItemThumbs items={r.duplicates} />
          </section>
        )}

        <div className="flex items-start gap-2">
          <ClaudiaAvatar className="size-8 shrink-0" />
          <p className="rounded-card rounded-tl-md bg-surface px-4 py-2 shadow-soft">{verdict(r.candidate, r.outfits.length, r.similar.length, r.duplicates.length > 0)}</p>
        </div>

        {r.outfits.length > 0 && (
          <section>
            <h2 className="mb-2 font-semibold">{r.outfits.length > TOP_OUTFITS ? `Die besten ${TOP_OUTFITS} von ${r.outfits.length} Outfits` : 'Outfits damit'}</h2>
            <ul className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
              {r.outfits.slice(0, TOP_OUTFITS).map((s, i) => (
                <li key={i} className="w-36 shrink-0">
                  <OutfitCard pieces={s.pieces} className="aspect-[3/4]" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {r.similar.length > 0 && (
          <section>
            <h2 className="mb-2 font-semibold">Ähnliches im Schrank</h2>
            <ItemThumbs items={r.similar} />
          </section>
        )}

        <button
          type="button"
          // cut out, recognised and reviewed like every new photo; the review shows up in the wardrobe
          onClick={() => void addToWardrobe(r.photo).then(() => navigate('/schrank', { replace: true }))}
          className={`${btn} bg-accent text-on-accent shadow-soft`}
        >
          Gekauft – in den Schrank übernehmen
        </button>
        {pickButtons('Nächstes Teil')}
      </div>
    </Page>
  )
}

function ItemThumbs({ items }: { items: Item[] }) {
  return (
    <ul className="flex gap-3">
      {items.map((i) => (
        <li key={i.id}>
          <Link to={`/schrank/${i.id}`} aria-label={CATEGORY_LABELS[i.category]}>
            <Cutout imageId={i.thumbnailId} alt={CATEGORY_LABELS[i.category]} className="size-20" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
