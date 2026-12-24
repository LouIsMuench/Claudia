import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { settingsRepo } from '../../db/repositories'
import { ClaudiaAvatar } from '../../ui/ClaudiaAvatar'
import { MaterialIcon } from '../../ui/MaterialIcon'
import { backupHint } from './reminder'

const clock = () => Date.now()

/** Reminds her to save a backup; swiping it away stores the day, so it stays gone for a week. */
export function BackupReminderCard() {
  const text = useLiveQuery(async () => {
    const [itemCount, lastBackupAt, snoozedAt] = await Promise.all([
      db.items.where('status').equals('active').count(),
      settingsRepo(db).get<number>('lastBackupAt'),
      settingsRepo(db).get<number>('backupHintSnoozedAt'),
    ])
    return backupHint({ itemCount, lastBackupAt, snoozedAt, now: clock() })
  })
  if (!text) return null
  return (
    <section className="mx-4 mb-3 flex shrink-0 items-center gap-2 rounded-card bg-surface p-2 pl-3 shadow-soft">
      <ClaudiaAvatar className="size-9 shrink-0" />
      <p className="flex-1 text-sm">{text}</p>
      <Link to="/mehr/backup" className="min-h-11 shrink-0 content-center rounded-full bg-accent px-4 text-sm font-medium text-on-accent active:scale-[0.98]">
        Sichern
      </Link>
      <button
        type="button"
        onClick={() => void settingsRepo(db).set('backupHintSnoozedAt', clock())}
        aria-label="Später"
        className="grid size-11 shrink-0 place-items-center rounded-full active:bg-surface-2"
      >
        <MaterialIcon name="close" className="size-5" />
      </button>
    </section>
  )
}
