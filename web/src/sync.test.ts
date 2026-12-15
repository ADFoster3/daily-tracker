import { beforeEach, expect, test, vi } from 'vitest'

// A pretend phone and a pretend server, so each kind of failure can be caused on purpose.
const DAY = '2026-12-15'
const profile = { heightCm: 180, birthDate: '1995-06-01', sex: 'male', waterGoalMl: 2366, proteinGoalG: 150, units: 'us' }

let server: {
  mode: 'ok' | 'noConnection' | 'signedOut' | 'answerLost' | 'down'
  hasProfile: boolean
  water: Map<string, object>
  weights: Map<string, object>
  writes: string[]
  beforeAnswer?: (path: string) => void
}
let app: typeof import('./entries') & typeof import('./storage') & typeof import('./sync')

const answer = (status: number, data?: unknown) =>
  new Response(data === undefined ? null : JSON.stringify(data), {
    status,
    headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
  })

async function pretendFetch(path: string, { method, body }: { method: string; body?: string }) {
  if (server.mode === 'noConnection') throw new TypeError('Failed to fetch')
  if (server.mode === 'down') return answer(502)
  if (server.mode === 'signedOut') return answer(401)

  if (method === 'GET') {
    const data = path.startsWith('/api/water') ? [...server.water.values()]
      : path === '/api/weight' ? [...server.weights.values()]
      : path === '/api/profile' ? profile
      : { email: 'me@example.com' }
    server.beforeAnswer?.(path)
    return path === '/api/profile' && !server.hasProfile ? answer(404) : answer(200, data)
  }

  const key = path.split('/').pop()!
  const table = path.startsWith('/api/water') ? server.water : server.weights
  const values = body ? JSON.parse(body) : null
  if (values?.amountMl === -1) return answer(400, { errors: { amountMl: ['No'] } })
  server.writes.push(`${method} ${path}`)
  if (method === 'DELETE') table.delete(key)
  else table.set(key, path.startsWith('/api/water') ? { id: key, ...values } : { date: key, ...values })
  if (server.mode === 'answerLost') throw new TypeError('Failed to fetch')
  return answer(204)
}

// Loads the app's code again, the way closing and reopening it would. The phone's storage stays.
async function openApp() {
  vi.resetModules()
  app = { ...(await import('./storage')), ...(await import('./sync')), ...(await import('./entries')) }
}

beforeEach(async () => {
  const phone = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => phone.get(key) ?? null,
    setItem: (key: string, value: string) => void phone.set(key, value),
  })
  vi.stubGlobal('fetch', pretendFetch)
  vi.useFakeTimers({ now: new Date(2026, 11, 15, 12), toFake: ['Date'] })
  server = { mode: 'ok', hasProfile: true, water: new Map(), weights: new Map(), writes: [] }
  await openApp()
})

test('a drink shows at once and then reaches the server', async () => {
  app.addWater(DAY, 237)
  expect(app.read().water).toHaveLength(1)

  expect(await app.sync()).toBe('done')
  expect(server.water.size).toBe(1)
  expect(app.read().waiting).toEqual([])
})

test.each(['noConnection', 'down'] as const)('%s: entries survive closing the app and are sent later', async (mode) => {
  server.mode = mode
  app.addWater(DAY, 237)
  app.setWeight(DAY, 81.65)
  expect(await app.sync()).toBe('offline')

  await openApp()
  expect(app.read().water).toHaveLength(1)
  expect(app.read().waiting).toHaveLength(2)

  server.mode = 'ok'
  await app.sync()
  expect([server.water.size, server.weights.size]).toEqual([1, 1])
  expect(app.read().waiting).toEqual([])
})

test('saved but the answer got lost: sending again counts it once', async () => {
  server.mode = 'answerLost'
  app.addWater(DAY, 237)
  await app.sync()
  server.mode = 'ok'
  await app.sync()

  expect(server.writes).toHaveLength(2)
  expect(server.water.size).toBe(1)
  expect(app.read().water).toHaveLength(1)
})

test('offline, only the newest change to the same thing is sent', async () => {
  server.mode = 'noConnection'
  app.setWeight(DAY, 90)
  app.setWeight(DAY, 81.65)
  app.addWater(DAY, 237)
  app.removeWater(app.read().water[0].id)
  await app.sync()
  server.mode = 'ok'
  await app.sync()

  expect(server.writes).toHaveLength(2)
  expect(server.weights.get(DAY)).toEqual({ date: DAY, weightKg: 81.65 })
  expect(server.water.size).toBe(0)
})

test('a drink added while refreshing does not vanish', async () => {
  server.beforeAnswer = (path) => {
    if (!path.startsWith('/api/water')) return
    server.beforeAnswer = undefined
    app.addWater(DAY, 355) // the server has already worked out an answer without this drink
  }
  await app.sync()

  expect(app.read().water.map((entry) => entry.amountMl)).toEqual([355])
  expect(server.water.size).toBe(1)
})

test('signed out: unsent entries are kept until you sign back in', async () => {
  server.mode = 'signedOut'
  app.addWater(DAY, 237)
  expect(await app.sync()).toBe('signedOut')
  expect(app.read().signedOut).toBe(true)
  expect(app.read().waiting).toHaveLength(1)

  server.mode = 'ok'
  await app.sync()
  expect(server.water.size).toBe(1)
  expect(app.read().signedOut).toBe(false)
})

test('a refresh that was under way does not bring back data after signing out', async () => {
  server.beforeAnswer = (path) => {
    if (path !== '/api/profile') return
    server.beforeAnswer = undefined
    app.forget({ signedOut: true })
    server.mode = 'signedOut'
  }
  expect(await app.sync()).toBe('signedOut')
  expect(app.read().profile).toBeNull()
})

test('a change the server refuses does not block the ones behind it', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  app.addWater(DAY, -1)
  app.addWater(DAY, 237)
  await app.sync()

  expect(server.water.size).toBe(1)
  expect(app.read().water.map((entry) => entry.amountMl)).toEqual([237])
})

test('a new account needs setting up', async () => {
  server.hasProfile = false
  expect(await app.sync()).toBe('needsSetup')
})

test('an entry from before midnight is still sent after it', async () => {
  server.mode = 'noConnection'
  app.addWater(DAY, 237)
  await app.sync()
  vi.setSystemTime(new Date(2026, 11, 16, 0, 5))
  server.mode = 'ok'
  await app.sync()

  expect([...server.water.values()]).toMatchObject([{ date: DAY, amountMl: 237 }])
})

test('damaged storage starts fresh instead of crashing', async () => {
  localStorage.setItem('daily-tracker', '{oops')
  expect(app.read().water).toEqual([])
})
