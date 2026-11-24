import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo } from 'react'
import { db } from '../db/db'

/** Object URL for an image from the images table; revoked when the id changes or on unmount. */
export function useImageUrl(id: string | undefined): string | undefined {
  const blob = useLiveQuery(async () => (id ? (await db.images.get(id))?.blob : undefined), [id])
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : undefined), [blob])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  // an unsaved image (shop-check) passes its own object URL instead of an id
  return id?.startsWith('blob:') ? id : url
}
