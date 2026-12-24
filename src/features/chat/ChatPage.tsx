import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { chatRepo, outfitsRepo, plansRepo, settingsRepo, wearRepo } from '../../db/repositories'
import type { ChatMessage, Id, Item, OutfitItems, ProposedChange, SearchSuggestion } from '../../types/domain'
import { BottomBar } from '../../ui/BottomBar'
import { Chip } from '../../ui/Chip'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { EmptyState } from '../../ui/EmptyState'
import { OutfitCard } from '../../ui/OutfitCard'
import { PlanDayButton } from '../../ui/PlanDayButton'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { Page } from '../../ui/Page'
import { Toast } from '../../ui/Toast'
import { useToast } from '../../ui/useToast'
import { useWeather } from '../today/useWeather'
import { changeText, decideChange } from '../memory/changes'
import { tryOnLink } from '../tryon/tryOn'
import { ask, SettingsError, type ChatPhoto } from './ask'
import { TREND_QUESTION, trendCents } from './trends'
import { cachedModels, getModels } from '../../services/openrouter/settings'
import { dayLabel, formatNumber, localDay } from '../../lib/format'
import { buyNewPiece, isNewPiece } from './newPiece'
import { photoSource } from '../../platform'
import { useImageUrl } from '../../ui/useImageUrl'
import { CATEGORY_LABELS } from '../../lib/labels'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { Cutout } from '../../ui/Cutout'
import { nearDuplicates } from '../../engine/duplicates'

const DEFAULT_QUESTION: Record<ChatPhoto['kind'], string> = {
  piece: 'Passt das zu meinem Schrank?',
  inspo: 'Was davon passt zu mir, und wie style ich das mit meinem Schrank nach?',
}

/** Rough cents for a trend answer with the chosen chat model; undefined while unknown (offline, model not listed). */
function useTrendCost() {
  const [cents, setCents] = useState<string>()
  useEffect(() => {
    let live = true
    Promise.all([getModels(), cachedModels()]).then(
      ([{ chat }, models]) => {
        const m = models.find((x) => x.id === chat)
        if (live && m) setCents(formatNumber(trendCents(m)))
      },
      () => {},
    )
    return () => void (live = false)
  }, [])
  return cents
}

const EXAMPLES = ['Was ziehe ich heute an?', 'Was passt zu meiner Lieblingshose?', 'Ich hab ein Date heute Abend – Ideen?']

export function ChatPage() {
  const messages = useLiveQuery(() => chatRepo(db).list())
  const items = useLiveQuery(() => db.items.toArray())
  const occasions = useLiveQuery(() => settingsRepo(db).occasions())
  const weather = useWeather()
  const [occasion, setOccasion] = useState<Id>()
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ text: string; settings: boolean }>()
  const { toast, say } = useToast()
  const [confirmClear, setConfirmClear] = useState(false)
  // a photo waiting to be sent with the next question; she says whether it is a piece to buy or an inspo
  const [photo, setPhoto] = useState<{ file: File; url: string; kind?: ChatPhoto['kind'] }>()
  const [photoMenu, setPhotoMenu] = useState(false)
  const [step, setStep] = useState('Claudia überlegt …')
  const trendCost = useTrendCost()
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages?.length, busy, error])

  // leaving the chat with a photo waiting kept its blob in memory until the app was reloaded
  const photoUrl = useRef<string>(undefined)
  useEffect(() => {
    photoUrl.current = photo?.url
  }, [photo])
  useEffect(() => () => void (photoUrl.current && URL.revokeObjectURL(photoUrl.current)), [])

  if (!messages || !items) return null
  // shop pieces photographed in the chat are shown like wardrobe items, but only here
  const byId = new Map([...items, ...messages.flatMap((m) => (m.newPiece ? [m.newPiece] : []))].map((i) => [i.id, i]))

  const pickPhoto = async (camera: boolean) => {
    setPhotoMenu(false)
    const [file] = await photoSource.pick({ camera, multiple: false })
    if (!file) return
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto({ file, url: URL.createObjectURL(file) })
  }
  const dropPhoto = () => {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto(undefined)
  }

  const send = async (question: string, trends = false) => {
    const q = question.trim() || (photo ? DEFAULT_QUESTION[photo.kind ?? 'piece'] : '')
    if (!q || busy || (photo && !photo.kind)) return
    setBusy(true)
    setError(undefined)
    if (!trends) setInput('')
    setStep(photo ? 'Ich schaue mir das Foto an …' : 'Claudia überlegt …')
    try {
      // the trend question never carries a photo; a waiting photo stays for the next question
      const shot = !trends && photo?.kind ? { file: photo.file, kind: photo.kind } : undefined
      await ask(q, occasion, weather.day, shot, setStep, { trends })
      if (shot) dropPhoto()
    } catch (e) {
      if (!trends) setInput(question)
      setError({ text: e instanceof Error ? e.message : 'Da ist etwas schiefgegangen. Versuch es noch einmal.', settings: e instanceof SettingsError })
    } finally {
      setBusy(false)
    }
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send(input)
  }


  if (!items.some((i) => i.status === 'active')) {
    return (
      <Page title="Claudia">
        <EmptyState
          title="Frag mich alles rund um deine Outfits"
          text="Sobald ein paar Teile in deinem Schrank sind, kann ich dir Outfits daraus vorschlagen."
          action={{ label: 'Zum Schrank', to: '/schrank' }}
        />
      </Page>
    )
  }

  return (
    <Page title="Claudia">
      <div className="flex flex-col gap-3 px-4 pb-[calc(13rem+env(safe-area-inset-bottom))]">
        {messages.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <ClaudiaAvatar className="size-14" />
            <p className="max-w-xs text-muted">Hi! Frag mich, was du anziehen sollst – ich kenne deinen Schrank, das Wetter und was du zuletzt getragen hast.</p>
            <div className="flex flex-col gap-2">
              {EXAMPLES.map((q) => (
                <button key={q} type="button" onClick={() => void send(q)} className="min-h-11 rounded-full border border-border bg-surface px-4 text-sm active:bg-surface-2">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <Message
            key={m.id}
            message={m}
            byId={byId}
            onSave={(o) => void outfitsRepo(db).save(o, 'chat', Date.now(), occasion).then(() => say('Im Lookbook gespeichert'))}
            onWear={(ids) => {
              const now = Date.now()
              void wearRepo(db)
                .wearOutfit(ids, localDay(now), now, { occasion, weather: weather.day })
                .then((logId) => say(logId ? 'Viel Spaß heute! Ist eingetragen.' : 'Die Teile stehen heute schon in deinem Tagebuch.'))
            }}
            onPlan={(o, d) => void plansRepo(db).add(o, d, 'chat', Date.now(), occasion).then(() => say(`Geplant für ${dayLabel(d)}`))}
          />
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-muted" aria-live="polite">
            <ClaudiaAvatar className="size-8 shrink-0 animate-pulse" />
            {step}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-card border border-border bg-surface p-3 text-sm">
            {error.text}
            {error.settings && (
              <Link to="/mehr/einstellungen" className="mt-2 block font-medium text-accent">
                Zu den Einstellungen
              </Link>
            )}
          </div>
        )}
        {messages.length > 0 && !busy &&
          (confirmClear ? (
            <div className="flex items-center justify-center gap-2 text-sm">
              <span className="text-muted">Ganzen Verlauf löschen?</span>
              <button
                type="button"
                onClick={() => void chatRepo(db).clear().then(() => setConfirmClear(false))}
                className="min-h-11 rounded-full px-3 font-medium text-red-700 dark:text-red-300"
              >
                Löschen
              </button>
              <button type="button" onClick={() => setConfirmClear(false)} className="min-h-11 rounded-full px-3">
                Abbrechen
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmClear(true)} className="min-h-11 self-center text-sm text-muted">
              Verlauf löschen
            </button>
          ))}
        <div ref={end} />
      </div>

      {/* occasion chips and input together above the navigation, in thumb reach */}
      <BottomBar>
        {photo && (
          <div className="flex items-center gap-3 px-4 pb-1">
            <img src={photo.url} alt="Dein Foto" className="size-14 rounded-xl object-cover" />
            {photo.kind ? (
              <p className="flex-1 text-sm text-muted">
                {photo.kind === 'piece' ? 'Ich schaue, ob das zu deinem Schrank passt.' : 'Ich sag dir, was an dem Look zu dir passt und wie du ihn nachstylst.'}{' '}
                <button type="button" onClick={() => setPhoto({ ...photo, kind: undefined })} className="min-h-11 text-accent underline">
                  Ändern
                </button>
              </p>
            ) : (
              <div className="flex flex-1 flex-col gap-1">
                <p className="text-sm font-medium">Was ist das?</p>
                <div className="flex flex-wrap gap-2">
                  <Chip selected={false} onClick={() => setPhoto({ ...photo, kind: 'piece' })}>
                    Teil zum Kaufen
                  </Chip>
                  <Chip selected={false} onClick={() => setPhoto({ ...photo, kind: 'inspo' })}>
                    Outfit-Inspo
                  </Chip>
                </div>
              </div>
            )}
            <button type="button" onClick={dropPhoto} aria-label="Foto entfernen" className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2">
              <MaterialIcon name="close" />
            </button>
          </div>
        )}
        {photoMenu ? (
          <div className="flex gap-2 px-4 pb-1">
            <Chip selected={false} onClick={() => void pickPhoto(true)}>
              Foto aufnehmen
            </Chip>
            <Chip selected={false} onClick={() => void pickPhoto(false)}>
              Aus Galerie
            </Chip>
            <Chip selected={false} onClick={() => setPhotoMenu(false)}>
              Abbrechen
            </Chip>
          </div>
        ) : (
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <button
            type="button"
            disabled={busy}
            onClick={() => void send(TREND_QUESTION, true)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-accent px-4 text-sm font-medium whitespace-nowrap active:scale-[0.97] disabled:opacity-40"
          >
            <MaterialIcon name="search" className="size-4" />
            Was ist gerade angesagt?{trendCost && <span className="font-normal text-muted">(ca. {trendCost} Cent)</span>}
          </button>
          <Chip selected={!occasion} onClick={() => setOccasion(undefined)}>
            Egal
          </Chip>
          {occasions?.map((o) => (
            <Chip key={o.id} selected={occasion === o.id} onClick={() => setOccasion(occasion === o.id ? undefined : o.id)}>
              {o.label}
            </Chip>
          ))}
        </div>
        )}
        <form onSubmit={onSubmit} className="flex gap-2 px-4 py-2">
          <button
            type="button"
            onClick={() => setPhotoMenu((m) => !m)}
            disabled={busy}
            aria-label="Foto: neues Teil oder Outfit-Inspo"
            aria-expanded={photoMenu}
            className="grid size-12 shrink-0 place-items-center rounded-full border border-border bg-surface active:bg-surface-2 disabled:opacity-40"
          >
            <MaterialIcon name="add_a_photo" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={photo ? DEFAULT_QUESTION[photo.kind ?? 'piece'] : 'Frag Claudia …'}
            aria-label="Frage an Claudia"
            enterKeyHint="send"
            className="min-h-12 flex-1 rounded-full border border-border bg-surface px-4"
          />
          <button
            type="submit"
            disabled={busy || (!input.trim() && !photo) || (!!photo && !photo.kind)}
            className="min-h-12 rounded-full bg-accent px-5 font-medium text-on-accent shadow-soft active:scale-[0.98] disabled:opacity-40"
          >
            Senden
          </button>
        </form>
      </BottomBar>
      <Toast text={toast} />
    </Page>
  )
}

function Message({
  message,
  byId,
  onSave,
  onWear,
  onPlan,
}: {
  message: ChatMessage
  byId: ReadonlyMap<Id, Item>
  onSave: (o: OutfitItems) => void
  onWear: (ids: Id[]) => void
  onPlan: (o: OutfitItems, date: string) => void
}) {
  if (message.role === 'user') {
    return (
      <div className="flex max-w-[85%] flex-col items-end gap-1 self-end">
        {message.newPiece && <NewPiecePhoto message={message} piece={message.newPiece} byId={byId} />}
        {message.inspoImageId && <InspoPhoto imageId={message.inspoImageId} />}
        <p className="rounded-card rounded-br-md bg-accent-soft px-4 py-2">{message.text}</p>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <ClaudiaAvatar className="size-8 shrink-0" />
        <p className="max-w-[85%] rounded-card rounded-tl-md bg-surface px-4 py-2 shadow-soft">{message.text}</p>
      </div>
      {message.changes?.map((c, i) => <ChangeCard key={i} messageId={message.id} index={i} change={c} />)}
      {!!message.outfits?.length && (
        <ul className="flex gap-3 overflow-x-auto pb-1 pl-10 [scrollbar-width:none]">
          {message.outfits.map((o, i) => {
            const { pieces, ids, missing } = resolveOutfit(o, byId)
            if (ids.some(isNewPiece))
              return (
                <li key={i} className="flex w-40 shrink-0 flex-col gap-1">
                  <OutfitCard pieces={pieces} missing={missing} className="aspect-[3/4]" />
                  <p className="text-center text-xs text-muted">mit dem neuen Teil</p>
                </li>
              )
            return (
              <li key={i} className="flex w-40 shrink-0 flex-col gap-1">
                <OutfitCard pieces={pieces} missing={missing} className="aspect-[3/4]" />
                <div className="flex">
                  <button type="button" disabled={!ids.length} onClick={() => onWear(ids)} className="min-h-11 flex-1 rounded-full text-sm font-medium active:bg-surface-2 disabled:opacity-40">
                    Heute an
                  </button>
                  <button
                    type="button"
                    aria-label="Im Lookbook speichern"
                    disabled={!ids.length}
                    onClick={() => onSave(o)}
                    className="grid size-11 place-items-center rounded-full active:bg-surface-2 disabled:opacity-40"
                  >
                    <MaterialIcon name="star" />
                  </button>
                  {!missing && (
                    <PlanDayButton onPick={(d) => onPlan(o, d)} className="grid size-11 place-items-center rounded-full active:bg-surface-2">
                      <MaterialIcon name="calendar_month" />
                    </PlanDayButton>
                  )}
                  {ids.length > 0 && (
                    <Link to={tryOnLink(o, 'chat')} aria-label="Anprobieren" className="grid size-11 place-items-center rounded-full active:bg-surface-2">
                      <MaterialIcon name="apparel" />
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {!!message.searches?.length && <Searches searches={message.searches} />}
      {!!message.sources?.length && <Sources sources={message.sources} />}
    </div>
  )
}

const decideClock = () => Date.now()

/** "Claudia möchte sich merken: …" with Übernehmen / Lieber nicht; nothing happens without her tap. */
function ChangeCard({ messageId, index, change }: { messageId: Id; index: number; change: ProposedChange }) {
  const decide = (accept: boolean) => void decideChange(db, messageId, index, accept, decideClock())
  return (
    <div className="ml-10 max-w-[85%] rounded-card border border-border bg-surface px-4 py-3">
      <p className="text-sm">{changeText(change)}</p>
      {change.state === 'open' ? (
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={() => decide(true)} className="min-h-11 flex-1 rounded-full bg-accent px-4 text-sm font-medium text-on-accent active:scale-[0.98]">
            Übernehmen
          </button>
          <button type="button" onClick={() => decide(false)} className="min-h-11 flex-1 rounded-full border border-border px-4 text-sm font-medium active:scale-[0.98]">
            Lieber nicht
          </button>
        </div>
      ) : (
        <p className="mt-1 text-xs text-muted">
          {change.state === 'accepted' ? (
            <>
              Übernommen · <Link to="/mehr/claudia" className="text-accent underline">ansehen</Link>
            </>
          ) : (
            'Nicht übernommen'
          )}
        </p>
      )}
    </div>
  )
}

/** Claudia's alternatives as Google searches; opens the browser (on the phone the system browser, outside the app). */
/** The web pages a trend answer is based on; they open in the browser like the search buttons. */
function Sources({ sources }: { sources: NonNullable<ChatMessage['sources']> }) {
  return (
    <div className="ml-10 flex flex-col gap-1 text-sm">
      <p className="text-xs text-muted">Quellen</p>
      {sources.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-1.5 text-accent underline">
          <span className="truncate">{s.title}</span>
        </a>
      ))}
    </div>
  )
}

function Searches({ searches }: { searches: SearchSuggestion[] }) {
  return (
    <div className="ml-10 flex flex-wrap gap-2">
      {searches.map((s) => (
        <a
          key={s.query}
          href={`https://www.google.com/search?q=${encodeURIComponent(s.query)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-medium active:bg-surface-2"
        >
          <MaterialIcon name="search" className="size-4" />
          {s.text}
        </a>
      ))}
    </div>
  )
}

/** Her inspo photo in the chat: clearly not part of her wardrobe. */
function InspoPhoto({ imageId }: { imageId: Id }) {
  const url = useImageUrl(imageId)
  return (
    <div className="flex w-56 flex-col gap-1 rounded-card bg-surface p-2 shadow-soft">
      {url && <img src={url} alt="Deine Outfit-Inspo" className="aspect-[3/4] w-full rounded-xl object-cover" />}
      <p className="px-1 text-xs text-muted">Inspo – nicht in deinem Schrank.</p>
    </div>
  )
}

/** The shop photo with a clear status: only for the assessment until she taps "Gekauft". */
function NewPiecePhoto({ message, piece, byId }: { message: ChatMessage; piece: Item; byId: ReadonlyMap<Id, Item> }) {
  const url = useImageUrl(piece.thumbnailId)
  const duplicates = message.pieceAdded ? [] : nearDuplicates(piece, [...byId.values()].filter((i) => !isNewPiece(i.id)))
  return (
    <div className="flex w-56 flex-col gap-1 rounded-card bg-surface p-2 shadow-soft">
      {url && <img src={url} alt={`Neues Teil: ${CATEGORY_LABELS[piece.category]}`} className="aspect-square w-full rounded-xl object-cover" />}
      {message.pieceAdded ? (
        <p className="flex items-center gap-1 px-1 text-xs text-muted">
          <MaterialIcon name="check" className="size-4" />
          Kommt in deinen Schrank – <Link to="/schrank" className="text-accent underline">prüfen</Link>
        </p>
      ) : (
        <>
          {duplicates.length > 0 && (
            <div className="flex flex-col gap-1 px-1">
              <p className="text-sm font-medium">Du hast schon fast das Gleiche:</p>
              <div className="flex gap-2">
                {duplicates.map((i) => (
                  <Link key={i.id} to={`/schrank/${i.id}`} aria-label={CATEGORY_LABELS[i.category]}>
                    <Cutout imageId={i.thumbnailId} alt={CATEGORY_LABELS[i.category]} className="size-14" />
                  </Link>
                ))}
              </div>
            </div>
          )}
          <p className="px-1 text-xs text-muted">Nur zur Einschätzung – nicht in deinem Schrank.</p>
          <button
            type="button"
            onClick={() => void buyNewPiece(message.id)}
            className="min-h-11 rounded-full bg-accent px-3 text-sm font-medium text-on-accent active:scale-[0.98]"
          >
            Gekauft – in den Schrank
          </button>
        </>
      )}
    </div>
  )
}

