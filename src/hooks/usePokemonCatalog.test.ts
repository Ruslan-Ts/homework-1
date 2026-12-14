import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Pokemon, PokemonPage } from '../types/pokemon'
import { usePokemonCatalog } from './usePokemonCatalog'

vi.mock('../api/pokeapi', () => ({ fetchPokemonPage: vi.fn() }))
const { fetchPokemonPage } = await import('../api/pokeapi')
const fetchMock = vi.mocked(fetchPokemonPage)

function makePage(offset: number, size: number): PokemonPage {
  const items: Pokemon[] = Array.from({ length: size }, (_, i) => ({
    id: offset + i + 1,
    name: `pokemon-${offset + i + 1}`,
    heightM: 1,
    weightKg: 1,
    types: [],
    stats: [],
    imageUrl: null,
  }))
  return { items, total: 100, hasMore: true, nextOffset: offset + size }
}

afterEach(() => {
  fetchMock.mockReset()
})

describe('usePokemonCatalog', () => {
  it('ignores a page whose request was superseded, even if it resolves', async () => {
    fetchMock.mockImplementationOnce(async (offset) => makePage(offset, 2))
    const { result } = renderHook(() => usePokemonCatalog())
    await waitFor(() => expect(result.current.items).toHaveLength(2))

    // Two requests for offset 2: the first is superseded by retry() but
    // resolves anyway, as a fully cached page would.
    let resolveStale: (page: PokemonPage) => void = () => {}
    fetchMock.mockImplementationOnce(
      () => new Promise((resolve) => (resolveStale = resolve)),
    )
    fetchMock.mockImplementationOnce(async (offset) => makePage(offset, 2))

    act(() => result.current.loadMore())
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.status).toBe('success'))

    await act(async () => resolveStale(makePage(2, 2)))

    expect(result.current.items.map((p) => p.id)).toEqual([1, 2, 3, 4])
  })

  it('requests the next page from the list offset, not from the item count', async () => {
    // Page of 3 where one detail failed: 2 items, but the list moved by 3.
    fetchMock.mockImplementationOnce(async () => ({
      ...makePage(0, 2),
      nextOffset: 3,
    }))
    fetchMock.mockImplementationOnce(async (offset) => makePage(offset, 2))
    const { result } = renderHook(() => usePokemonCatalog())
    await waitFor(() => expect(result.current.status).toBe('success'))

    act(() => result.current.loadMore())
    await waitFor(() => expect(result.current.items).toHaveLength(4))

    expect(fetchMock).toHaveBeenLastCalledWith(3, expect.any(Number), expect.any(AbortSignal))
  })
})
