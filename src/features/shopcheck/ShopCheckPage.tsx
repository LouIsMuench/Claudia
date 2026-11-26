import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db } from '../../db/db'
import { imagesRepo, itemsRepo } from '../../db/repositories'
import { outfitsWith, type Suggestion } from '../../engine/recommend'
import { BlockedError, OfflineError } from '../../lib/errors'
import { CATEGORY_LABELS } from '../../lib/labels'
import { photoSource } from '../../platform'
import { classifyCutout, prepareCutout } from '../../pipeline/appQueue'
import { ModelDownloadHint } from '../../ui/ModelDownloadHint'
import type { Draft } from '../../pipeline/classification'
import { resizePhoto } from '../../pipeline/images'
import type { Item } from '../../types/domain'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { Cutout } from '../../ui/Cutout'
import { OutfitCard } from '../../ui/OutfitCard'
import { Page } from '../../ui/Page'
import { NOT_WORN_DAYS_DEFAULT } from '../wardrobe/WardrobePage'
import { engineProfile } from '../profile/profile'
import { similarItems, verdict } from './assess'

const TOP_OUTFITS = 5

interface Result {
  photo: Blob
  cutout: Blob
  thumbnail: Blob
  /** object URL of the thumbnail, used as the candidate's image id until it is bought */
  url: string
  draft: Draft
  aiRaw: unknown
  candidate: Item
  outfits: Suggestion[]
  similar: Item[]
}

type State =
  | { step: 'idle' }
  | { step: 'working'; text: string }
  | { step: 'done'; result: Result }
  | { step: 'error'; text: string; settings?: boolean }

/** Runs the catalog pipeline on one photo, but keeps everything in memory: nothing is stored until "Gekauft". */
async function analyse(file: File, onStep: (text: string) => void): Promise<Result> {
  if (!navigator.onLine) throw new OfflineError()
  onStep('Foto wird vorbereitet …')
  const photo = await resizePhoto(file).catch(() => {
    throw new Error('Das Foto konnte ich nicht öffnen. Versuch es bitte mit einem anderen.')
  })
  onStep('Ich stelle das Teil frei …')
  const { cutout, thumbnail } = await prepareCutout(photo)
  onStep('Ich schaue mir das Teil an …')
  const { draft, json } = await classifyCutout(cutout)
  const url = URL.createObjectURL(thumbnail)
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
  const items = (await db.items.toArray()).filter((i) => i.status === 'active')
  const notWornDays = (await db.settings.get('notWornDays'))?.value
  const ctx = { now, longUnwornDays: typeof notWornDays === 'number' ? notWornDays : NOT_WORN_DAYS_DEFAULT, profile: await engineProfile(db) }
  const outfits = outfitsWith(items, candidate, ctx)
  return { photo, cutout, thumbnail, url, draft, aiRaw: json, candidate, outfits, similar: similarItems(items, candidate) }
}

/** "Gekauft": now the images and the item go into the wardrobe. */
async function buy(r: Result): Promise<string> {
  return db.transaction('rw', db.images, db.items, async () => {
    const [photoOriginalId, photoCutoutId, thumbnailId] = await Promise.all([r.photo, r.cutout, r.thumbnail].map((b) => imagesRepo(db).put(b)))
    return itemsRepo(db).add(
      { ...r.draft, photoOriginalId: photoOriginalId!, photoCutoutId: photoCutoutId!, thumbnailId: thumbnailId!, favorite: false, status: 'active', aiRaw: r.aiRaw, userEdited: false },
      Date.now(),
    )
  })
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
          <ModelDownloadHint />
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
          <Cutout imageId={r.url} alt={CATEGORY_LABELS[r.draft.category]} className="size-28 shrink-0" />
          <div>
            <p className="text-lg font-semibold">{CATEGORY_LABELS[r.draft.category]}</p>
            <p className="text-sm text-muted">{r.draft.colors.map((c) => c.name).join(', ')}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <ClaudiaAvatar className="size-8 shrink-0" />
          <p className="rounded-card rounded-tl-md bg-surface px-4 py-2 shadow-soft">{verdict(r.candidate, r.outfits.length, r.similar.length)}</p>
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
            <ul className="flex gap-3">
              {r.similar.map((i) => (
                <li key={i.id}>
                  <Link to={`/schrank/${i.id}`} aria-label={CATEGORY_LABELS[i.category]}>
                    <Cutout imageId={i.thumbnailId} alt={CATEGORY_LABELS[i.category]} className="size-20" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <button
          type="button"
          onClick={() => void buy(r).then((id) => navigate(`/schrank/${id}`, { replace: true }))}
          className={`${btn} bg-accent text-on-accent shadow-soft`}
        >
          Gekauft – in den Schrank übernehmen
        </button>
        {pickButtons('Nächstes Teil')}
      </div>
    </Page>
  )
}
