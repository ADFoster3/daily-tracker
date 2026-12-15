import { request } from './http'

export type WaterEntry = { id: string; date: string; amountMl: number; loggedAt: string }
export type WeightEntry = { date: string; weightKg: number }

export function getWater(date: string) {
  return request<WaterEntry[]>('GET', `/api/water?date=${date}`)
}

export function getWeights() {
  return request<WeightEntry[]>('GET', '/api/weight')
}
