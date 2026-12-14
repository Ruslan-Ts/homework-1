import { useCallback, useEffect, useState } from 'react'
import { fetchPokemonPage, searchPokemonByName } from '../api/pokeapi'
import type { Pokemon } from '../types/pokemon'

export const PAGE_SIZE = 20

type Status = 'loading' | 'success' | 'error'

interface CatalogState {
  items: Pokemon[]
  total: number | null
  hasMore: boolean
  nextOffset: number
  status: Status
}

const initialState: CatalogState = {
  items: [],
  total: null,
  hasMore: true,
  nextOffset: 0,
  status: 'loading',
}

/** The page to fetch. `attempt` changes on retry so the effect runs again. */
interface PageRequest {
  offset: number
  attempt: number
}

/** Without a query it pages through the catalog; with one, through the name matches. */
export function usePokemonCatalog(query = '') {
  const [state, setState] = useState<CatalogState>(initialState)
  const [request, setRequest] = useState<PageRequest>({ offset: 0, attempt: 0 })

  // A new query starts a new list from the first page.
  const [prevQuery, setPrevQuery] = useState(query)
  if (query !== prevQuery) {
    setPrevQuery(query)
    setState(initialState)
    setRequest({ offset: 0, attempt: 0 })
  }

  useEffect(() => {
    const controller = new AbortController()
    const { offset } = request
    const loadPage = query.trim()
      ? searchPokemonByName(query, offset, PAGE_SIZE, controller.signal)
      : fetchPokemonPage(offset, PAGE_SIZE, controller.signal)

    loadPage.then(
      (page) => {
        // A superseded request can still resolve, e.g. from the cache.
        if (controller.signal.aborted) return
        setState((prev) => ({
          items: offset === 0 ? page.items : [...prev.items, ...page.items],
          total: page.total,
          hasMore: page.hasMore,
          nextOffset: page.nextOffset,
          status: 'success',
        }))
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState((prev) => ({ ...prev, status: 'error' }))
      },
    )

    return () => controller.abort()
  }, [request, query])

  const loadMore = useCallback(() => {
    if (state.status === 'loading' || !state.hasMore) return
    setState((prev) => ({ ...prev, status: 'loading' }))
    setRequest({ offset: state.nextOffset, attempt: 0 })
  }, [state.status, state.hasMore, state.nextOffset])

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, status: 'loading' }))
    setRequest((prev) => ({ ...prev, attempt: prev.attempt + 1 }))
  }, [])

  return { ...state, loadMore, retry }
}
