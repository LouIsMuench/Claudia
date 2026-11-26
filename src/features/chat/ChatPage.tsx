import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { chatRepo, outfitsRepo, settingsRepo, wearRepo } from '../../db/repositories'
import { localDay } from '../../lib/format'
import type { ChatMessage, Id, Item, OutfitItems, ProposedChange } from '../../types/domain'
import { Chip } from '../../ui/Chip'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { EmptyState } from '../../ui/EmptyState'
import { OutfitCard } from '../../ui/OutfitCard'
import { resolveOutfit } from '../../ui/resolveOutfit'
import { Page } from '../../ui/Page'
import { Toast } from '../../ui/Toast'
import { useWeather } from '../today/useWeather'
import { changeText, decideChange } from '../memory/changes'
import { tryOnLink } from '../tryon/tryOn'
import { ask, NoKeyError } from './ask'
import { MaterialIcon } from '../../ui/MaterialIcon'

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
  const [toast, setToast] = useState<string>()
  const [confirmClear, setConfirmClear] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages?.length, busy, error])

  if (!messages || !items) return null
  const byId = new Map(items.map((i) => [i.id, i]))

  const say = (text: string) => {
    setToast(text)
    setTimeout(() => setToast(undefined), 2200)
  }

  const send = async (question: string) => {
    const q = question.trim()
    if (!q || busy) return
    setBusy(true)
    setError(undefined)
    setInput('')
    try {
      await ask(q, occasion, weather.day)
    } catch (e) {
      setInput(q)
      setError({ text: e instanceof Error ? e.message : 'Da ist etwas schiefgegangen. Versuch es noch einmal.', settings: e instanceof NoKeyError })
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
              void wearRepo(db).log(ids, localDay(now), now).then(() => say('Viel Spaß heute! Ist eingetragen.'))
            }}
          />
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-muted" aria-live="polite">
            <ClaudiaAvatar className="size-8 shrink-0 animate-pulse" />
            Claudia überlegt …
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
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mx-auto w-full max-w-xl bg-bg/95 pt-2 backdrop-blur">
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <Chip selected={!occasion} onClick={() => setOccasion(undefined)}>
            Egal
          </Chip>
          {occasions?.map((o) => (
            <Chip key={o.id} selected={occasion === o.id} onClick={() => setOccasion(occasion === o.id ? undefined : o.id)}>
              {o.label}
            </Chip>
          ))}
        </div>
        <form onSubmit={onSubmit} className="flex gap-2 px-4 py-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Frag Claudia …"
            aria-label="Frage an Claudia"
            enterKeyHint="send"
            className="min-h-12 flex-1 rounded-full border border-border bg-surface px-4"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="min-h-12 rounded-full bg-accent px-5 font-medium text-on-accent shadow-soft active:scale-[0.98] disabled:opacity-40"
          >
            Senden
          </button>
        </form>
      </div>
      <Toast text={toast} />
    </Page>
  )
}

function Message({
  message,
  byId,
  onSave,
  onWear,
}: {
  message: ChatMessage
  byId: ReadonlyMap<Id, Item>
  onSave: (o: OutfitItems) => void
  onWear: (ids: Id[]) => void
}) {
  if (message.role === 'user') {
    return <p className="max-w-[85%] self-end rounded-card rounded-br-md bg-accent-soft px-4 py-2">{message.text}</p>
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
