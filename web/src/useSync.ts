import { useCallback, useEffect, useState } from 'react'
import { read } from './storage'
import { sync, type SyncResult } from './sync'

// Keeps the phone and the server in step while the app is open, and reports how it last went.
// iPhones don't let web apps do this while closed, so it catches up each time you come back.
export function useSync() {
  const [result, setResult] = useState<SyncResult | null>(null) // null: no answer yet
  const syncNow = useCallback(async () => {
    // Back to "no answer yet", except during setup, where that would wipe a half-filled form.
    setResult((last) => (last === 'needsSetup' ? last : null))
    setResult(await sync())
  }, [])

  useEffect(() => {
    const check = () => {
      // While signed out there is nobody to send entries for.
      if (document.visibilityState === 'visible' && !read().signedOut) void syncNow()
    }
    check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    // Every 30 seconds, but only if something is still waiting.
    const timer = setInterval(() => {
      if (read().waiting.length > 0) check()
    }, 30_000)

    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
      clearInterval(timer)
    }
  }, [syncNow])

  return { result, syncNow }
}
