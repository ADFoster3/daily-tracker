import { read } from './storage'
import { change } from './sync'

// What the entry sheets call. Each one updates the phone at once and lets sync.ts do the sending.

export function addWater(date: string, amountMl: number) {
  // The phone makes up the id, so the server can tell a resend from a second drink.
  const entry = { id: crypto.randomUUID(), date, amountMl, loggedAt: new Date().toISOString() }
  const { id, ...body } = entry
  change({ water: [...read().water, entry], lastWaterMl: amountMl }, { method: 'PUT', path: `/api/water/${id}`, body })
}

export function removeWater(id: string) {
  change({ water: read().water.filter((entry) => entry.id !== id) }, { method: 'DELETE', path: `/api/water/${id}` })
}

export function setWeight(date: string, weightKg: number) {
  const others = read().weights.filter((entry) => entry.date !== date)
  // Dates written year-first sort correctly as plain text.
  const weights = [...others, { date, weightKg }].sort((a, b) => a.date.localeCompare(b.date))
  change({ weights }, { method: 'PUT', path: `/api/weight/${date}`, body: { weightKg } })
}

export function removeWeight(date: string) {
  const weights = read().weights.filter((entry) => entry.date !== date)
  change({ weights }, { method: 'DELETE', path: `/api/weight/${date}` })
}
