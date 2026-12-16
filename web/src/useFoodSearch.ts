import { useEffect, useState } from 'react'
import { searchFoods, type FoodSearch } from './api/foods'
import { ApiError } from './api/http'

// "unavailable": our server answered, but couldn't search. "offline": no answer at all.
export type SearchState = 'idle' | 'searching' | 'unavailable' | 'offline' | FoodSearch

export type Search = { state: SearchState; retry: () => void }

// Searches once you pause typing, and gives back what to show right now.
export function useFoodSearch(text: string): Search {
  const [attempt, setAttempt] = useState(0)
  const [answer, setAnswer] = useState<{ key: string; state: SearchState } | null>(null)

  const words = text.trim().toLowerCase()
  const key = `${attempt} ${words}`

  useEffect(() => {
    if (words.length < 2) return
    let wanted = true
    const timer = setTimeout(async () => {
      let state: SearchState
      try {
        state = await searchFoods(words)
      } catch (error) {
        state = error instanceof ApiError ? 'unavailable' : 'offline'
      }
      // A slow answer to an earlier search must not replace a newer one.
      if (wanted) setAnswer({ key, state })
    }, 400)
    return () => {
      wanted = false
      clearTimeout(timer)
    }
  }, [words, key])

  const state = words.length < 2 ? 'idle' : answer?.key === key ? answer.state : 'searching'
  return { state, retry: () => setAttempt((last) => last + 1) }
}
