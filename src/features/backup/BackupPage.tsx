import { useState } from 'react'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { formatDate, localDay } from '../../lib/format'
import { Page } from '../../ui/Page'
import { fileSaver } from '../../platform'
import { useSetting } from '../settings/useSetting'
import { BackupError } from '../../lib/errors'

// JSZip is only needed here, so it loads on demand instead of with the app.
const loadBackup = () => import('./backup')

const btn = 'min-h-12 rounded-full px-5 font-medium active:scale-[0.98] disabled:opacity-50'

export function BackupPage() {
  const lastBackup = useSetting<number>('lastBackupAt')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string }>()
  const [pendingFile, setPendingFile] = useState<File>()

  async function doExport() {
    setBusy(true)
    setMessage(undefined)
    try {
      const now = Date.now()
      const zip = await (await loadBackup()).exportBackup(db, now)
      const blob = new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
      const how = await fileSaver.save(`claudia-sicherung-${localDay(now)}.zip`, blob)
      if (how === 'canceled') return
      await settingsRepo(db).set('lastBackupAt', now)
      setMessage({
        ok: true,
        text:
          how === 'shared'
            ? 'Fertig! Leg die Sicherung am besten in Google Drive ab, dann ist sie auch bei einem neuen Handy da.'
            : 'Die Sicherung liegt jetzt in deinen Downloads. Leg sie am besten zusätzlich in Google Drive ab.',
      })
    } catch {
      setMessage({ ok: false, text: 'Das Sichern hat nicht geklappt. Ist noch genug Speicher frei?' })
    } finally {
      setBusy(false)
    }
  }

  async function doImport(file: File) {
    setPendingFile(undefined)
    setBusy(true)
    setMessage(undefined)
    try {
      const { items, dropped } = await (await loadBackup()).importBackup(db, file)
      // dropped items would crash the app, so she learns about them instead of wondering where they went
      const lost = dropped ? ` ${dropped === 1 ? 'Ein Teil war' : `${dropped} Teile waren`} beschädigt und ${dropped === 1 ? 'ist' : 'sind'} nicht dabei.` : ''
      setMessage({ ok: true, text: `Fertig! ${items === 1 ? '1 Teil ist' : `${items} Teile sind`} wieder da.${lost}` })
    } catch (e) {
      setMessage({ ok: false, text: e instanceof BackupError ? e.message : 'Das Wiederherstellen hat nicht geklappt. Dein Schrank ist unverändert.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page title="Sichern" back="/mehr">
      <div className="space-y-4 px-4">
        <section className="rounded-card bg-surface p-4 shadow-soft">
          <h2 className="font-medium">Schrank sichern</h2>
          <p className="mt-1 text-sm text-muted">
            Alle Teile, Fotos, Outfits und Einstellungen in einer Datei. Dein API-Key ist nicht dabei.
            {lastBackup ? ` Zuletzt gesichert am ${formatDate(lastBackup)}.` : ' Du hast noch nie gesichert.'}
          </p>
          <button type="button" disabled={busy} onClick={() => void doExport()} className={`${btn} mt-3 bg-accent text-on-accent shadow-soft`}>
            Sicherung speichern
          </button>
        </section>

        <section className="rounded-card bg-surface p-4 shadow-soft">
          <h2 className="font-medium">Wiederherstellen</h2>
          <p className="mt-1 text-sm text-muted">Holt einen gesicherten Schrank zurück, zum Beispiel auf einem neuen Handy.</p>
          {!pendingFile ? (
            <label className={`${btn} mt-3 inline-flex cursor-pointer items-center border border-border`}>
              Sicherung auswählen
              <input
                type="file"
                accept=".zip,application/zip"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) setPendingFile(file)
                }}
              />
            </label>
          ) : (
            <div role="alertdialog" aria-label="Wiederherstellen bestätigen" className="mt-3">
              <p className="font-medium">Deinen jetzigen Schrank ersetzen?</p>
              <p className="mt-1 text-sm text-muted">Alles, was gerade in der App ist, wird durch „{pendingFile.name}“ ersetzt.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void doImport(pendingFile)} className={`${btn} bg-accent text-on-accent`}>
                  Ersetzen
                </button>
                <button type="button" onClick={() => setPendingFile(undefined)} className={`${btn} border border-border`}>
                  Abbrechen
                </button>
              </div>
            </div>
          )}
        </section>

        {busy && <p className="text-center text-sm text-muted">Einen Moment …</p>}
        {message && (
          <p role="status" className={`text-center text-sm ${message.ok ? 'text-muted' : 'text-red-700 dark:text-red-300'}`}>
            {message.text}
          </p>
        )}
      </div>
    </Page>
  )
}
