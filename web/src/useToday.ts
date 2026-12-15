import { useEffect, useState } from 'react'

// The current date, by the phone's clock.
// An app on the Home Screen can stay open for days, so this checks again each time you come back
// to it, and every half minute in case you are using it at midnight.
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const check = () => {
      const now = new Date()
      // Keeping the old value when the day is the same saves redrawing the screen for nothing.
      setToday((last) => (last.toDateString() === now.toDateString() ? last : now))
    }
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, 30_000)
    // React runs this when the screen goes away, so old listeners don't pile up.
    return () => {
      document.removeEventListener('visibilitychange', check)
      clearInterval(timer)
    }
  }, [])

  return today
}
