import { useSyncExternalStore } from 'react'
import type { WaterEntry, WeightEntry } from './api/entries'
import type { FoodEntry } from './api/foods'
import type { Profile } from './api/profile'
import type { Food } from './nutrition'

// One change the server hasn't confirmed yet, written as the request that will send it.
export type Change = { id: string; method: 'PUT' | 'DELETE'; path: string; body?: unknown }

// Everything the app keeps on the phone.
export type Saved = {
  signedOut: boolean
  email: string | null // whose data this is
  profile: Profile | null
  water: WaterEntry[]
  lastWaterMl: number // what the + button adds
  weights: WeightEntry[] // oldest first
  foods: Food[] // every food this person has used, made up or marked as a favorite
  foodEntries: FoodEntry[] // the last 30 days, oldest first
  waiting: Change[] // the waiting list, oldest first
}

const KEY = 'daily-tracker'
const empty: Saved = {
  signedOut: false,
  email: null,
  profile: null,
  water: [],
  lastWaterMl: 237,
  weights: [],
  foods: [],
  foodEntries: [],
  waiting: [],
}

// localStorage holds text, so we keep the last text we read and what it turned into.
// React needs to be handed the same object back when nothing has changed.
let lastText: string | null = null
let lastSaved = empty

export function read(): Saved {
  const text = localStorage.getItem(KEY)
  if (text !== lastText) {
    lastText = text
    lastSaved = parse(text)
  }
  return lastSaved
}

function parse(text: string | null): Saved {
  try {
    // Starting from "empty" fills in anything an older version of the app didn't save.
    return { ...empty, ...JSON.parse(text ?? '{}') }
  } catch {
    return empty
  }
}

const listeners = new Set<() => void>()

// Replaces the given parts, keeps the rest, and tells the screen to redraw.
export function write(changes: Partial<Saved>) {
  localStorage.setItem(KEY, JSON.stringify({ ...read(), ...changes }))
  listeners.forEach((listener) => listener())
}

// Forgets everything. Used when signing out, or when someone else signs in.
export function clear(changes: Partial<Saved>) {
  write({ ...empty, ...changes })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener) // a change made in another tab
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

// For components: the saved data, redrawn whenever it changes.
export function useSaved(): Saved {
  return useSyncExternalStore(subscribe, read)
}
