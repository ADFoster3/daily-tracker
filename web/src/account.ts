import { register, signIn, signOut } from './api/auth'
import { ApiError } from './api/http'
import { read, write } from './storage'
import { forget, sync } from './sync'

export { register }

export async function signInAs(email: string, password: string) {
  await signIn(email, password)
  // The same person coming back keeps their unsent entries. Anyone else starts clean, so one
  // person's entries can never be sent to another person's account.
  const samePerson = read().email?.toLowerCase() === email.toLowerCase()
  if (samePerson) write({ signedOut: false })
  else forget({ email })
}

// Warns before losing anything that hasn't reached the server.
export async function signOutSafely() {
  if (read().waiting.length > 0) await sync() // one last try
  if (read().signedOut) return // that try found the session had already ended

  const unsent = read().waiting.length
  if (unsent > 0 && !window.confirm(`${unsent} unsent ${unsent === 1 ? 'change' : 'changes'} will be lost. Sign out anyway?`)) return

  try {
    await signOut()
  } catch (error) {
    // 401 means already signed out, which is what we wanted.
    if (!(error instanceof ApiError && error.status === 401)) {
      window.alert("Couldn't reach the server, so you're still signed in. Try again in a minute.")
      return
    }
  }
  forget({ signedOut: true })
}
