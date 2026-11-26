import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { db } from '../../db/db'
import { outfitKey } from '../../db/repositories'
import { formatNumber } from '../../lib/format'
import { CATEGORY_LABELS } from '../../lib/labels'
import { imagePricing } from '../../services/openrouter/client'
import { getModels } from '../../services/openrouter/settings'
import type { Outfit, OutfitItems } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { EmptyState } from '../../ui/EmptyState'
import { OutfitCard } from '../../ui/OutfitCard'
import { Page } from '../../ui/Page'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { useImageUrl } from '../../ui/useImageUrl'
import { useSetting } from '../settings/useSetting'
import { avatarId, type Avatar } from './avatar'
import { cancelRun, clearRunError, runKey, startRun, useRun } from './runner'
import { estimateUsd, findTryOn, tryOnPieces } from './tryOn'

const SLOTS = ['top', 'bottom', 'onepiece', 'shoes', 'layer', 'belt', 'outerwear'] as const
const SOURCES: readonly Outfit['source'][] = ['claudia', 'manual', 'chat', 'shopcheck']

const cents = (usd: number) => `${formatNumber(usd * 100)} Cent`

/** USD estimate for one image with `refs` references; null = could not be priced. */
function useEstimate(refs: number) {
  const [usd, setUsd] = useState<number | null>()
  useEffect(() => {
    let live = true
    getModels()
      .then(({ image }) => imagePricing(image))
      .then(
        (eps) => live && setUsd(estimateUsd(eps, refs) ?? null),
        () => live && setUsd(null),
      )
    return () => void (live = false)
  }, [refs])
  return usd
}

function useSeconds(since: number | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!since) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [since])
  return since ? Math.max(0, Math.round((now - since) / 1000)) : 0
}

export function TryOnPage() {
  const [params, setParams] = useSearchParams()
  const items: OutfitItems = Object.fromEntries(SLOTS.flatMap((s) => (params.get(s) ? [[s, params.get(s)!]] : [])))
  const source = SOURCES.find((s) => s === params.get('source')) ?? 'manual'
  const key = outfitKey(items)

  const avatar = useSetting<Avatar>('avatar')
  const apiKeySet = useSetting<boolean>('apiKeySet')
  const all = useLiveQuery(() => db.items.toArray())
  const aId = avatar ? avatarId(avatar) : undefined
  const cached = useLiveQuery(async () => (aId ? ((await findTryOn(db, items, aId)) ?? null) : null), [key, aId])
  const imageUrl = useImageUrl(cached?.tryOnImageId)
  const rk = aId ? runKey(items, aId) : undefined
  const run = useRun(rk)
  const seconds = useSeconds(run?.status === 'running' ? run.startedAt : undefined)
  const [again, setAgain] = useState(false)

  const byId = new Map((all ?? []).map((i) => [i.id, i]))
  const pieces = tryOnPieces(items, byId)
  const refs = pieces.length + (avatar?.kind === 'photo' ? 1 : 0)
  const estimate = useEstimate(refs)

  if (avatar === undefined || apiKeySet === undefined || !all || cached === undefined) return null

  if (!avatar) {
    return (
      <Page title="Anprobe" back="/">
        <EmptyState
          title="Erst brauche ich deinen Avatar"
          text="Mach ein Ganzkörperfoto von dir oder nimm die neutrale Figur – dann probiere ich Outfits für dich an."
          action={{ label: 'Avatar anlegen', to: '/mehr/avatar' }}
        />
      </Page>
    )
  }

  const { pieces: card, missing } = resolveOutfit(items, byId)
  const jackets = all.filter((i) => i.slot === 'outerwear' && i.status === 'active')
  // belt and layer the try-on leaves out (more than 4 garments)
  const dropped = (['belt', 'layer'] as const).flatMap((s) => {
    const item = items[s] && !(s === 'belt' && items.onepiece) ? byId.get(items[s]) : undefined
    return item && !pieces.some((p) => p.slot === s) ? [CATEGORY_LABELS[item.category]] : []
  })
  const complete = pieces.some((p) => p.slot === 'onepiece' || p.slot === 'top' || p.slot === 'bottom')
  const running = run?.status === 'running'
  const showImage = imageUrl && !again && !running

  const start = () => {
    setAgain(false)
    if (rk) clearRunError(rk)
    void startRun(items, byId, source)
  }
  const setJacket = (id?: string) =>
    setParams(
      (p) => {
        if (id) p.set('outerwear', id)
        else p.delete('outerwear')
        return p
      },
      { replace: true },
    )

  const btn = 'flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'

  return (
    <Page title="Anprobe" back="/">
      <div className="relative mx-auto mb-3 aspect-[2/3] h-[58dvh] max-w-[calc(100%-2rem)] overflow-hidden rounded-card bg-surface-2">
        {showImage ? (
          <img src={imageUrl} alt="Du im Outfit" className="h-full w-full object-contain" />
        ) : (
          <OutfitCard pieces={card} missing={missing} className={`h-full ${running ? 'opacity-40' : ''}`} />
        )}
        {running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center" aria-live="polite">
            <ClaudiaAvatar className="size-16 animate-pulse" />
            <p className="font-medium">Ich ziehe dir das Outfit an … {seconds} s</p>
            <p className="text-sm text-muted">Das dauert oft eine Minute. Du kannst solange in der App weiterstöbern – das Bild landet hier.</p>
          </div>
        )}
      </div>

      {jackets.length > 0 && !running && (
        <div className="mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <Chip selected={!items.outerwear} onClick={() => setJacket()}>
            Ohne Jacke
          </Chip>
          {jackets.map((j) => (
            <Chip key={j.id} selected={items.outerwear === j.id} onClick={() => setJacket(j.id)}>
              {CATEGORY_LABELS[j.category]} {j.colors[0]?.name ?? ''}
            </Chip>
          ))}
        </div>
      )}

      <div className="mx-4 space-y-3">
        {run?.status === 'error' && <p className="text-sm text-red-600 dark:text-red-400">{run.message}</p>}
        {!complete && <p className="text-sm text-muted">Für die Anprobe brauche ich ein Oberteil, eine Hose oder ein Kleid aus deinem Schrank.</p>}
        {dropped.length > 0 && (
          <p className="text-sm text-muted">
            {dropped.join(' und ')} lasse ich weg – mehr als 4 Teile schafft die Anprobe nicht.
            {items.outerwear ? ' Wähl „Ohne Jacke“, wenn du alles sehen willst.' : ''}
          </p>
        )}
        {!apiKeySet && (
          <p className="text-sm text-muted">
            Für die Anprobe brauche ich deinen API-Key.{' '}
            <Link to="/mehr/einstellungen" className="text-accent underline">
              Zu den Einstellungen
            </Link>
          </p>
        )}

        {running ? (
          <button type="button" onClick={() => rk && cancelRun(rk)} className={`${btn} w-full border border-border bg-surface`}>
            Abbrechen
          </button>
        ) : showImage ? (
          <>
            {cached?.tryOnMeta && cached.tryOnMeta.cost > 0 && <p className="text-xs text-muted">Dieses Bild hat {cents(cached.tryOnMeta.cost)} gekostet.</p>}
            <button type="button" onClick={() => setAgain(true)} className={`${btn} w-full border border-border bg-surface`}>
              Neu generieren
            </button>
          </>
        ) : (
          complete &&
          !!apiKeySet && (
            <>
              <p className="text-sm text-muted">
                {estimate === undefined
                  ? 'Ich schaue nach dem Preis …'
                  : estimate === null
                    ? 'Den Preis für dieses Bildmodell kann ich gerade nicht abrufen. Ohne Preis starte ich keine Anprobe – prüf dein Internet oder wähle in den Einstellungen ein anderes Modell.'
                    : `Ein Bild kostet ca. ${cents(estimate)} von deinem OpenRouter-Guthaben.`}
              </p>
              <div className="flex gap-3">
                {again && (
                  <button type="button" onClick={() => setAgain(false)} className={`${btn} border border-border bg-surface`}>
                    Zurück
                  </button>
                )}
                <button type="button" disabled={!estimate} onClick={start} className={`${btn} bg-accent text-on-accent shadow-soft`}>
                  {estimate ? `Anprobieren (ca. ${cents(estimate)})` : 'Anprobieren'}
                </button>
              </div>
            </>
          )
        )}
        <Link to="/mehr/avatar" className="block min-h-11 py-3 text-center text-sm text-muted underline">
          {avatar.kind === 'photo' ? 'Avatar-Foto ändern' : 'Mit neutraler Figur · eigenes Foto anlegen'}
        </Link>
      </div>
    </Page>
  )
}
