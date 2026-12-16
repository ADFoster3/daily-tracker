import { getAccount } from './api/auth'
import { getWater, getWeights } from './api/entries'
import { getFoodEntries, getFoods } from './api/foods'
import { ApiError, request } from './api/http'
import { getProfile } from './api/profile'
import { daysBefore, todayIso } from './dates'
import { clear, read, write, type Change, type Saved } from './storage'

export type SyncResult = 'done' | 'offline' | 'signedOut' | 'needsSetup'

// Goes up with every change made on the phone. See refresh() for why.
let version = 0

// Saves a change on the phone right away, and puts what the server needs to hear on the waiting
// list. Most changes are one request. Logging a new food is two: the food and the entry.
export function change(data: Partial<Saved>, ...toSend: Omit<Change, 'id'>[]) {
  version++
  let { waiting } = read()
  for (const next of toSend) {
    // Only the newest change to the same thing matters, so it replaces any older one still waiting.
    const others = waiting.filter((other) => other.path !== next.path)
    const added = { ...next, id: crypto.randomUUID() }
    // The server refuses an entry whose food it doesn't know, so foods go to the front.
    waiting = next.path.startsWith('/api/foods/') ? [added, ...others] : [...others, added]
  }
  write({ ...data, waiting })
  void sync()
}

// Forgets this person's data. Raising the version stops a refresh that is under way from
// putting it back.
export function forget(changes: Partial<Saved>) {
  version++
  clear(changes)
}

let running: Promise<SyncResult> | null = null

// Sends what is waiting, then fetches the latest. Asking again while it runs joins the same run.
export function sync(): Promise<SyncResult> {
  running ??= run().finally(() => {
    running = null
  })
  return running
}

async function run(): Promise<SyncResult> {
  try {
    // Sending comes first. Fetching first would bring back a day without the unsent entries.
    do {
      await sendWaiting()
    } while (!(await refresh()))
    return 'done'
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      write({ signedOut: true }) // the data stays, ready for when you sign back in
      return 'signedOut'
    }
    // Only the profile request can mean "not set up yet".
    if (error instanceof ApiError && error.status === 404 && error.path === '/api/profile') return 'needsSetup'
    return 'offline' // no connection, or the server is waking up: everything stays on the list
  }
}

async function sendWaiting() {
  for (let next = read().waiting[0]; next; next = read().waiting[0]) {
    try {
      await request(next.method, next.path, next.body)
    } catch (error) {
      // 400 means the server will never accept this one, and keeping it would block the rest.
      // The app checks values before saving, so this shouldn't happen. Anything else is retried.
      if (!(error instanceof ApiError && error.status === 400)) throw error
      console.error('The server refused a change', next, error.errors)
    }
    // Removed by id: the list may have changed while we waited for the answer.
    const sent = next.id
    write({ waiting: read().waiting.filter((waiting) => waiting.id !== sent) })
  }
}

// Returns false if something changed on the phone meanwhile. The answer is then already out of
// date, and saving it would make the new entry vanish from the screen.
async function refresh(): Promise<boolean> {
  const before = version
  const [profile, water, weights, foods, foodEntries, email] = await Promise.all([
    getProfile(),
    getWater(todayIso()),
    getWeights(),
    getFoods(),
    getFoodEntries(daysBefore(todayIso(), 29)), // 30 days, counting today
    read().email ?? getAccount().then((account) => account.email),
  ])
  if (version !== before) return false
  write({ signedOut: false, email, profile, water, weights, foods, foodEntries })
  return true
}
