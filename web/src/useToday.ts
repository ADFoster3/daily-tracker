import { useEffect, useState } from 'react'

// The current date, by the phone's clock.
// An app on the Home Screen can stay open for days, so this checks again each time you come back
// to it. Otherwise it would still say yesterday in the morning.
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') setToday(new Date())
    }
    document.addEventListener('visibilitychange', check)
    // React runs this when the screen goes away, so old listeners don't pile up.
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  return today
}
