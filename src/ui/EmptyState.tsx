import { Link } from 'react-router'
import { ClaudiaAvatar } from './ClaudiaAvatar'

type Props = {
  title: string
  text: string
  action?: { label: string; to: string }
}

export function EmptyState({ title, text, action }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
      <ClaudiaAvatar className="size-16" />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="max-w-xs text-muted">{text}</p>
      {action && (
        <Link
          to={action.to}
          className="mt-2 inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-on-accent shadow-soft active:scale-[0.98]"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}
