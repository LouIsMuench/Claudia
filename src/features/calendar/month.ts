/** The days of a month as local days (YYYY-MM-DD), padded with `undefined` so the first day sits under its weekday (week starts Monday). */
export function monthGrid(year: number, month: number): (string | undefined)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const count = new Date(year, month + 1, 0).getDate()
  const pad = (n: number) => String(n).padStart(2, '0')
  return [...Array<undefined>(lead), ...Array.from({ length: count }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`)]
}
