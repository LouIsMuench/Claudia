import { AVOID_LABELS, STYLE_LABELS } from '../../lib/labels'
import { AVOIDS, STYLES, type StyleProfile } from '../../types/domain'
import { Chip } from '../../ui/Chip'

type Choice = Pick<StyleProfile, 'likes' | 'avoid'>
const toggled = <T,>(list: readonly T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

/** The two chip rows of the style profile; shared by the onboarding and "Mein Stil". */
export function StyleChooser({ value, onChange }: { value: Choice; onChange: (next: Choice) => void }) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 text-sm font-medium text-muted">Was ziehst du gern an?</h3>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Chip key={s} selected={value.likes.includes(s)} onClick={() => onChange({ ...value, likes: toggled(value.likes, s) })}>
              {STYLE_LABELS[s]}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-medium text-muted">Was trägst du nie?</h3>
        <div className="flex flex-wrap gap-2">
          {AVOIDS.map((a) => (
            <Chip key={a} selected={value.avoid.includes(a)} onClick={() => onChange({ ...value, avoid: toggled(value.avoid, a) })}>
              {AVOID_LABELS[a]}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  )
}
