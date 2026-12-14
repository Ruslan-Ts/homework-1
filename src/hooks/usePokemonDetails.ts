import { useCallback, useEffect, useState } from 'react'
import { fetchPokemonDetails } from '../api/pokeapi'
import type { PokemonDetails } from '../types/pokemon'

type DetailsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; details: PokemonDetails }

export function usePokemonDetails(id: number) {
  const [state, setState] = useState<DetailsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  // Another Pokémon starts from the loading state.
  const [prevId, setPrevId] = useState(id)
  if (id !== prevId) {
    setPrevId(id)
    setState({ status: 'loading' })
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchPokemonDetails(id, controller.signal).then(
      (details) => {
        // A superseded request can still resolve, e.g. from the cache.
        if (controller.signal.aborted) return
        setState({ status: 'success', details })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState({ status: 'error' })
      },
    )
    return () => controller.abort()
  }, [id, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
