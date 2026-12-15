import { request } from './http'

// Matches ProfileResponse on the server. Always metric.
export type Profile = {
  heightCm: number
  birthDate: string // "1995-06-01"
  sex: 'male' | 'female'
  waterGoalMl: number
  proteinGoalG: number
  units: 'us' | 'metric'
}

// What the setup form sends: the same fields, but any of them may still be empty (null).
// The server decides what is allowed and says which fields need fixing.
export type ProfileDraft = { [Field in keyof Profile]: Profile[Field] | null }

export function getProfile() {
  return request<Profile>('GET', '/api/profile')
}

export function saveProfile(draft: ProfileDraft) {
  return request<Profile>('PUT', '/api/profile', draft)
}
