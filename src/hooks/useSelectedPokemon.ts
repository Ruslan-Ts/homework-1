import { useCallback, useEffect, useRef, useState } from 'react'

const PARAM = 'pokemon'
/** Marks history entries this hook pushed, so closing can go Back instead of leaving one behind. */
const STATE_KEY = 'pokemonDialog'

function readId(): number | null {
  const value = new URLSearchParams(window.location.search).get(PARAM)
  if (!value || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return id > 0 ? id : null
}

function urlWith(id: number | null): string {
  const url = new URL(window.location.href)
  if (id === null) url.searchParams.delete(PARAM)
  else url.searchParams.set(PARAM, String(id))
  return url.pathname + url.search + url.hash
}

function pushedByUs(): boolean {
  const state: unknown = window.history.state
  return typeof state === 'object' && state !== null && STATE_KEY in state
}

/** The Pokémon open in the details dialog, kept in sync with `?pokemon=`. */
export function useSelectedPokemon() {
  const [selectedId, setSelectedId] = useState<number | null>(readId)
  // history.back() is async: until popstate arrives, another close must not go back again.
  const backPending = useRef(false)

  useEffect(() => {
    const onPopState = () => {
      backPending.current = false
      setSelectedId(readId())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  /** Opens the dialog with a new history entry, so Back closes it. */
  const open = useCallback((id: number) => {
    window.history.pushState({ [STATE_KEY]: true }, '', urlWith(id))
    setSelectedId(id)
  }, [])

  /** Shows another Pokémon in the open dialog without a new history entry. */
  const replace = useCallback((id: number) => {
    window.history.replaceState(window.history.state, '', urlWith(id))
    setSelectedId(id)
  }, [])

  const close = useCallback(() => {
    if (backPending.current) return
    if (pushedByUs()) {
      // popstate then clears the selection.
      backPending.current = true
      window.history.back()
    } else {
      // Opened from a link: there is no entry of ours to go back from.
      window.history.replaceState(window.history.state, '', urlWith(null))
      setSelectedId(null)
    }
  }, [])

  return { selectedId, open, replace, close }
}
