import { Chip } from './Chip'

/** A setting that is on or off, as two chips. */
export function OnOff({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <span className="flex shrink-0 gap-2">
        <Chip selected={value} onClick={() => onChange(true)}>
          An
        </Chip>
        <Chip selected={!value} onClick={() => onChange(false)}>
          Aus
        </Chip>
      </span>
    </div>
  )
}
