import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db } from '../../db/db'
import { feedbackRepo, outfitKey, outfitsRepo, plansRepo, settingsRepo, wearRepo } from '../../db/repositories'
import type { Suggestion } from '../../engine/recommend'
import { jacketHint } from '../../engine/recommend'
import { dayLabel, localDay } from '../../lib/format'
import { avatarId, avatarRepo } from '../tryon/avatar'
import { tryOnLink } from '../tryon/tryOn'
import { Chip } from '../../ui/Chip'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { Cutout } from '../../ui/Cutout'
import { EmptyState } from '../../ui/EmptyState'
import { Page } from '../../ui/Page'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { Toast } from '../../ui/Toast'
import type { Id, Plan } from '../../types/domain'
import { OutfitCard } from '../../ui/OutfitCard'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { emptyText } from './emptyText'
import { TripReminderCards } from '../trips/TripReminderCards'
import { SwipeStack, type Verdict } from './SwipeStack'
import { useStack } from './useStack'
import { useWeather } from './useWeather'
import { WeatherCard } from './WeatherCard'

const ids = (s: Suggestion) => [s.pieces.top, s.pieces.bottom, s.pieces.onepiece, s.pieces.shoes, s.pieces.layer, s.pieces.belt].flatMap((i) => (i ? [i.id] : []))
const outfitItems = (s: Suggestion) => ({
  top: s.pieces.top?.id,
  bottom: s.pieces.bottom?.id,
  onepiece: s.pieces.onepiece?.id,
  shoes: s.pieces.shoes?.id,
  layer: s.pieces.layer?.id,
  belt: s.pieces.belt?.id,
})

const clock = () => Date.now()

const TOAST: Record<Verdict, string> = {
  like: 'Gemerkt: gefällt dir.',
  dislike: 'Okay, merk ich mir.',
  wearToday: 'Viel Spaß heute! Ist eingetragen.',
}

export function TodayPage() {
  const navigate = useNavigate()
  const weather = useWeather()
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const items = useLiveQuery(() => db.items.where('status').equals('active').toArray())
  const [occasion, setOccasion] = useState<Id>()
  const [refresh, setRefresh] = useState(0)
  const [toast, setToast] = useState<string>()
  /** the wear log just written by "Heute anziehen": offer a photo or note (Phase 7.3) */
  const [memoryLog, setMemoryLog] = useState<Id>()
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const engineWeather = weather.day
  // wait for the cached forecasts (or a failed load) so the stack is not computed twice
  const ready = weather.place !== undefined && !weather.pending
  const { stack, pop } = useStack(occasion, engineWeather, ready, refresh)
  const hint = items && jacketHint(items, engineWeather)
  // try-on images already made on her current avatar, by outfit key (same cache rule as the try-on page)
  const avatar = useLiveQuery(() => avatarRepo(db).get())
  const tryOns = useLiveQuery(async () => {
    const aId = avatar ? avatarId(avatar) : undefined
    const rows = aId ? await db.outfits.filter((o) => !!o.tryOnImageId && o.tryOnMeta?.avatarId === aId).toArray() : []
    return new Map(rows.map((o) => [outfitKey(o.items), o.tryOnImageId!]))
  }, [avatar])
  const occasionLabel = occasions?.find((o) => o.id === occasion)?.label
  // Phase 7.5: today's first planned outfit she has not worn yet goes in front of the stack
  const [skipPlan, setSkipPlan] = useState<Id>()
  const plannedToday = useLiveQuery(async () => {
    const day = localDay(clock())
    const [plans, logs] = await Promise.all([db.plans.where('date').equals(day).toArray(), db.wearLogs.where('date').equals(day).toArray()])
    const worn = new Set(logs.flatMap((l) => l.itemIds))
    return plans.find((p) => Object.values(p.items).some((id) => typeof id === 'string' && !worn.has(id)))
  })
  const byId = new Map(items?.map((i) => [i.id, i]))
  const plan = plannedToday && plannedToday.id !== skipPlan ? plannedToday : undefined

  const say = (text: string) => {
    setToast(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(undefined), 2200)
  }

  const onSwipe = (s: Suggestion, verdict: Verdict) => {
    pop()
    const now = clock()
    void feedbackRepo(db).add({ itemIds: ids(s), verdict, occasion, weatherSnapshot: engineWeather, createdAt: now })
    if (verdict === 'wearToday') void wearRepo(db).log(ids(s), localDay(now), now).then(setMemoryLog)
    say(TOAST[verdict])
  }

  const wearPlan = (p: Plan) => {
    const now = clock()
    const { ids } = resolveOutfit(p.items, byId)
    void feedbackRepo(db).add({ itemIds: ids, verdict: 'wearToday', occasion: p.occasion, weatherSnapshot: engineWeather, createdAt: now })
    void wearRepo(db).log(ids, localDay(now), now).then(setMemoryLog)
    say(TOAST.wearToday)
  }

  const onPlan = (s: Suggestion, d: string) => {
    void plansRepo(db).add(outfitItems(s), d, 'suggestion', clock(), occasion).then(() => say(`Geplant für ${dayLabel(d)}`))
  }

  const onSave = (s: Suggestion) => {
    void outfitsRepo(db).save(outfitItems(s), 'claudia', clock(), occasion).then(() => say('Im Lookbook gespeichert'))
  }

  if (items && items.length === 0) {
    return (
      <Page title="Heute">
        <WeatherCard weather={weather} />
        <EmptyState
          title="Noch keine Vorschläge"
          text="Sobald ein paar Teile in deinem Schrank sind, stelle ich dir hier jeden Tag passende Outfits zusammen."
          action={{ label: 'Zum Schrank', to: '/schrank' }}
        />
      </Page>
    )
  }

  const empty = stack?.empty && emptyText(stack.empty, occasionLabel, engineWeather?.feelsLike)
  const calendar = (
    <Link to="/kalender" aria-label="Kalender" className="grid size-11 place-items-center rounded-full active:bg-surface-2">
      <MaterialIcon name="calendar_month" />
    </Link>
  )
  return (
    <Page title="Heute" action={calendar}>
      {/* fills the screen between header and bottom nav, so swiping up never has to compete with page scrolling */}
      <div className="flex h-[calc(100dvh-8rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col overflow-y-auto">
        <WeatherCard weather={weather} />
        <div className="mb-2 flex shrink-0 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <Chip selected={!occasion} onClick={() => setOccasion(undefined)}>
            Egal
          </Chip>
          {occasions?.map((o) => (
            <Chip key={o.id} selected={occasion === o.id} onClick={() => setOccasion(occasion === o.id ? undefined : o.id)}>
              {o.label}
            </Chip>
          ))}
        </div>
        <TripReminderCards />
        {memoryLog && (
          <section className="mx-4 mb-3 flex shrink-0 items-center gap-2 rounded-card bg-surface p-2 pl-3 shadow-soft">
            <ClaudiaAvatar className="size-9 shrink-0" />
            <p className="flex-1 text-sm">Foto oder Notiz dazu?</p>
            <button
              type="button"
              onClick={() => void navigate(`/kalender/erinnerung/${memoryLog}`)}
              className="min-h-11 rounded-full bg-accent px-4 text-sm font-medium text-on-accent active:scale-[0.98]"
            >
              Ja
            </button>
            <button type="button" onClick={() => setMemoryLog(undefined)} aria-label="Überspringen" className="grid size-11 place-items-center rounded-full active:bg-surface-2">
              <MaterialIcon name="close" className="size-5" />
            </button>
          </section>
        )}
        {hint && (
          <section className="mx-4 mb-3 flex shrink-0 items-center gap-3 rounded-card bg-surface p-2 shadow-soft">
            {hint.item ? <Cutout imageId={hint.item.thumbnailId} alt="Jacke" className="size-10 shrink-0 rounded-xl" /> : <ClaudiaAvatar className="size-9 shrink-0" />}
            <p className="text-sm">{hint.text}</p>
          </section>
        )}
        {plan ? (
          <section className="mx-4 flex min-h-0 flex-1 flex-col gap-3 pb-3">
            <h2 className="font-semibold">Geplant für heute</h2>
            <OutfitCard {...resolveOutfit(plan.items, byId)} className="min-h-0 flex-1" />
            <div className="flex gap-2">
              <button type="button" onClick={() => wearPlan(plan)} className="min-h-12 flex-1 rounded-full bg-accent font-medium text-on-accent shadow-soft active:scale-[0.98]">
                Anziehen
              </button>
              <button type="button" onClick={() => setSkipPlan(plan.id)} className="min-h-12 flex-1 rounded-full bg-surface font-medium shadow-soft active:scale-[0.98]">
                Doch was anderes
              </button>
            </div>
          </section>
        ) : empty ? (
          <EmptyState title={empty.title} text={empty.text} action={stack.empty?.filter === 'occasion' ? undefined : { label: 'Zum Schrank', to: '/schrank' }} />
        ) : stack && stack.suggestions.length === 0 ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <ClaudiaAvatar className="size-14" />
            <p className="text-muted">Das waren alle Vorschläge für jetzt.</p>
            <button
              type="button"
              onClick={() => setRefresh((r) => r + 1)}
              className="min-h-12 rounded-full bg-accent px-6 font-medium text-on-accent shadow-soft active:scale-[0.98]"
            >
              Neue Vorschläge
            </button>
          </div>
        ) : (
          stack && <SwipeStack suggestions={stack.suggestions} onSwipe={onSwipe} onSave={onSave} onPlan={onPlan} onTryOn={(s) => void navigate(tryOnLink(outfitItems(s), 'claudia'))}
              tryOnImageOf={(s) => tryOns?.get(outfitKey(outfitItems(s)))}
            />
        )}
      </div>
      <Toast text={toast} />
    </Page>
  )
}
