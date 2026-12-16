import { beforeEach, expect, test, vi } from 'vitest'
import { nutritionFor, type Food } from './nutrition'

// A pretend phone and a pretend server, so each kind of failure can be caused on purpose.
const DAY = '2026-12-15'
const profile = { heightCm: 180, birthDate: '1995-06-01', sex: 'male', waterGoalMl: 2366, proteinGoalG: 150, units: 'us' }
const egg: Food = {
  id: 'usda-1', name: 'Egg', brand: null, servingGrams: 100, kcal: 140, proteinG: 12, fatG: 10, carbsG: 1,
  kcalEstimated: false, portions: [{ name: 'egg', grams: 50 }], favorite: false,
}
const toast: Food = { ...egg, id: 'usda-2', name: 'Toast', kcal: 300, portions: [{ name: 'slice', grams: 30 }] }

let server: {
  mode: 'ok' | 'noConnection' | 'signedOut' | 'answerLost' | 'down'
  hasProfile: boolean
  water: Map<string, object>
  weights: Map<string, object>
  foods: Map<string, object>
  foodEntries: Map<string, object>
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
      : path === '/api/foods' ? [...server.foods.values()]
      : path.startsWith('/api/food-entries') ? [...server.foodEntries.values()]
      : path === '/api/profile' ? profile
      : { email: 'me@example.com' }
    server.beforeAnswer?.(path)
    return path === '/api/profile' && !server.hasProfile ? answer(404) : answer(200, data)
  }

  const key = path.split('/').pop()!
  const table = path.startsWith('/api/water') ? server.water
    : path.startsWith('/api/foods') ? server.foods
    : path.startsWith('/api/food-entries') ? server.foodEntries
    : server.weights
  const values = body ? JSON.parse(body) : null
  if (values?.amountMl === -1) return answer(400, { errors: { amountMl: ['No'] } })
  // Like the real server: an entry's food has to be there first.
  if (values?.foodId && !server.foods.has(values.foodId)) return answer(400, { errors: { foodId: ['No'] } })
  server.writes.push(`${method} ${path}`)
  if (method === 'DELETE') table.delete(key)
  else table.set(key, table === server.weights ? { date: key, ...values } : { id: key, ...values })
  if (server.mode === 'answerLost') throw new TypeError('Failed to fetch')
  return answer(204)
}

// Loads the app's code again, the way closing and reopening it would. The phone's storage stays.
async function openApp() {
  vi.resetModules()
  app = { ...(await import('./storage')), ...(await import('./sync')), ...(await import('./entries')) }
}

const item = (meal: 'breakfast' | 'lunch' | 'snack', food: Food, quantity: number, unit: string) =>
  ({ meal, food, quantity, unit, numbers: nutritionFor(food, quantity, unit)! })
const log = (...args: Parameters<typeof item>) => app.logFoods(DAY, [item(...args)])

beforeEach(async () => {
  const phone = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => phone.get(key) ?? null,
    setItem: (key: string, value: string) => void phone.set(key, value),
  })
  vi.stubGlobal('fetch', pretendFetch)
  vi.useFakeTimers({ now: new Date(2026, 11, 15, 12), toFake: ['Date'] })
  server = { mode: 'ok', hasProfile: true, water: new Map(), weights: new Map(), foods: new Map(), foodEntries: new Map(), writes: [] }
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

test('logging a new food saves the food and the entry', async () => {
  log('breakfast', egg, 2, 'egg')
  expect(app.read().foodEntries).toMatchObject([{ meal: 'breakfast', foodId: 'usda-1', kcal: 140, proteinG: 12 }])

  await app.sync()
  expect(server.foods.get('usda-1')).toEqual(egg)
  expect([...server.foodEntries.values()]).toEqual(app.read().foodEntries)
})

test('logging a food already on the list sends only the entry', async () => {
  log('breakfast', egg, 2, 'egg')
  await app.sync()
  server.writes = []
  log('snack', egg, 1, 'egg')
  await app.sync()

  expect(server.writes).toEqual([expect.stringContaining('/api/food-entries/')])
  expect(server.foodEntries.size).toBe(2)
})

test('offline, foods are always sent before the entries that use them', async () => {
  const refused = vi.spyOn(console, 'error').mockImplementation(() => {})
  server.mode = 'noConnection'
  log('breakfast', egg, 2, 'egg')
  log('breakfast', toast, 1, 'slice')
  app.saveFood({ ...egg, favorite: true }) // sent again, after its entry was already waiting
  await openApp()
  expect(app.read().foodEntries).toHaveLength(2)

  server.mode = 'ok'
  await app.sync()
  expect(refused).not.toHaveBeenCalled()
  expect(server.foodEntries.size).toBe(2)
  expect(server.foods.get('usda-1')).toMatchObject({ favorite: true })
})

test('correcting a food leaves logged entries alone until their amount changes', async () => {
  log('breakfast', egg, 2, 'egg')
  const { id } = app.read().foodEntries[0]
  app.saveFood({ ...egg, kcal: 160 })
  app.changeFoodEntry(id, { meal: 'dinner' })
  expect(app.read().foodEntries).toMatchObject([{ meal: 'dinner', kcal: 140 }])

  app.changeFoodEntry(id, { quantity: 1 })
  expect(app.read().foodEntries).toMatchObject([{ meal: 'dinner', quantity: 1, kcal: 80 }])
  await app.sync()
  expect([...server.foodEntries.values()]).toMatchObject([{ meal: 'dinner', quantity: 1, kcal: 80 }])
})

test('a removed food entry is removed on the server too, but the food stays', async () => {
  log('lunch', egg, 2, 'egg')
  await app.sync()
  app.removeFoodEntries([app.read().foodEntries[0].id])
  expect(app.read().foodEntries).toEqual([])

  await app.sync()
  expect([server.foodEntries.size, server.foods.size]).toEqual([0, 1])
})

test('asks for 30 days of food entries, counting today', async () => {
  const asked: string[] = []
  server.beforeAnswer = (path) => void asked.push(path)
  await app.sync()
  expect(asked).toContain('/api/food-entries?from=2026-11-16')
})

test('data saved by the version before food still opens', () => {
  localStorage.setItem('daily-tracker', JSON.stringify({ email: 'me@example.com', lastWaterMl: 355 }))
  expect(app.read()).toMatchObject({ lastWaterMl: 355, foods: [], foodEntries: [] })
})

test('a whole meal is logged in order, and undone, in one go', async () => {
  const ids = app.logFoods(DAY, [item('breakfast', egg, 2, 'egg'), item('breakfast', toast, 1, 'slice')])
  await app.sync()
  expect([server.foods.size, server.foodEntries.size]).toEqual([2, 2])
  const [first, second] = app.read().foodEntries
  expect([first.foodId, second.foodId]).toEqual(['usda-1', 'usda-2'])
  expect(first.loggedAt < second.loggedAt).toBe(true)

  app.removeFoodEntries(ids)
  await app.sync()
  expect([app.read().foodEntries.length, server.foodEntries.size]).toEqual([0, 0])
})

test('undoing while offline leaves nothing behind', async () => {
  server.mode = 'noConnection'
  app.removeFoodEntries(log('lunch', egg, 1, 'egg'))
  server.mode = 'ok'
  await app.sync()
  expect([app.read().foodEntries.length, server.foodEntries.size]).toEqual([0, 0])
})
