/** Local calendar day as 'YYYY-MM-DD' (WearLog.date). */
export function localDay(now: number): string {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** e.g. "3. November 2026" */
export const formatDate = (ts: number) => new Date(ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

/** German decimal with exactly two digits, e.g. 0,03 */
export const formatNumber = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** A local day (YYYY-MM-DD) as "Dienstag, 24. November". */
export const dayLabel = (date: string) => new Date(`${date}T12:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

/** A local day moved by `n` days (noon avoids daylight-saving edges). */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00`)
  d.setDate(d.getDate() + n)
  return localDay(d.getTime())
}
