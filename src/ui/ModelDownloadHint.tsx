import { useSyncExternalStore } from 'react'
import { modelDownload } from '../pipeline/appQueue'

/** Shown only while the background-removal model downloads, i.e. on the very first cutout. */
export function ModelDownloadHint() {
  const p = useSyncExternalStore(modelDownload.subscribe, modelDownload.get)
  if (p === undefined) return null
  return (
    <p className="mt-2 text-sm text-muted">
      Beim ersten Mal lade ich die Freistell-Hilfe herunter (ca. 90 MB, am besten im WLAN): {Math.round(p * 100)} %
      <progress value={p} className="mt-1 block w-full accent-accent" />
    </p>
  )
}
