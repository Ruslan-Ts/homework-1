import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Pokemon, PokemonPage } from '../types/pokemon'
import { usePokemonCatalog } from './usePokemonCatalog'

vi.mock('../api/pokeapi', () => ({ fetchPokemonPage: vi.fn(), searchPokemonByName: vi.fn() }))
const { fetchPokemonPage, searchPokemonByName } = await import('../api/pokeapi')
const fetchMock = vi.mocked(fetchPokemonPage)
const searchMock = vi.mocked(searchPokemonByName)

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
  searchMock.mockReset()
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

  it('replaces the catalog with search results when the query changes', async () => {
    fetchMock.mockImplementation(async (offset) => makePage(offset, 2))
    searchMock.mockImplementation(async () => ({
      ...makePage(40, 1),
      total: 1,
      hasMore: false,
      nextOffset: 1,
    }))
    const { result, rerender } = renderHook(({ query }) => usePokemonCatalog(query), {
      initialProps: { query: '' },
    })
    await waitFor(() => expect(result.current.items).toHaveLength(2))

    rerender({ query: 'pika' })
    await waitFor(() => expect(result.current.items.map((p) => p.id)).toEqual([41]))

    expect(searchMock).toHaveBeenLastCalledWith('pika', 0, expect.any(Number), expect.any(AbortSignal))
    expect(result.current.total).toBe(1)
  })

  it('reports success with no items when nothing matches', async () => {
    searchMock.mockImplementation(async () => ({
      items: [],
      total: 0,
      hasMore: false,
      nextOffset: 0,
    }))
    const { result } = renderHook(() => usePokemonCatalog('zzz'))

    await waitFor(() => expect(result.current.status).toBe('success'))

    expect(result.current.items).toEqual([])
    expect(result.current.total).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
