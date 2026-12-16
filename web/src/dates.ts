// Turns separate numbers into the text the server expects, like "1995-06-01".
// Returns null if there is no such day, like February 30.
export function toIsoDate(year: number, month: number, day: number): string | null {
  const pad = (value: number, length: number) => String(value).padStart(length, '0')
  const text = `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`

  // Given February 30, some browsers refuse and others quietly move on to March 2.
  // So a date only counts as real if it reads back exactly as we wrote it.
  const date = new Date(`${text}T00:00:00Z`)
  const isReal = !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)
  return isReal ? text : null
}

// Today by the phone's clock and time zone, like "2026-12-15".
export function todayIso(now = new Date()): string {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())!
}

// Whole days from one date to another. Both are read as UTC, where every day has 24 hours,
// so a clock change in between can't throw off the count.
export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000
}

// The date a number of days before another one.
export function daysBefore(date: string, days: number): string {
  return new Date(Date.parse(date) - days * 86_400_000).toISOString().slice(0, 10)
}

const shortFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

// "2026-12-15" becomes "Dec 15".
export function shortDate(date: string): string {
  return shortFormat.format(Date.parse(date))
}
