import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL, fetchPokemonPage, searchPokemonByName } from './pokeapi'

function pokemonJson(id: number) {
  return {
    id,
    name: `pokemon-${id}`,
    height: 7,
    weight: 69,
    types: [{ slot: 1, type: { name: 'grass', url: '' } }],
    stats: [{ base_stat: 45, stat: { name: 'hp', url: '' } }],
    sprites: { front_default: null },
  }
}

// Each test uses its own offset, so the module-level cache never overlaps.
function mockApi(offset: number, ids: number[], failingIds: number[]) {
  const detailUrl = (id: number) => `${API_BASE_URL}/pokemon/${id}/`
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.startsWith(`${API_BASE_URL}/pokemon?`)) {
        return Response.json({
          count: 1000,
          next: 'next-page',
          previous: null,
          results: ids.map((id) => ({ name: `pokemon-${id}`, url: detailUrl(id) })),
        })
      }
      const id = Number(url.split('/').at(-2))
      if (failingIds.includes(id)) return new Response('Not Found', { status: 404 })
      return Response.json(pokemonJson(id))
    }),
  )
  return offset
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('fetchPokemonPage', () => {
  it('keeps the other Pokémon when one detail request fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const offset = mockApi(100, [101, 102, 103], [102])

    const page = await fetchPokemonPage(offset, 3)

    expect(page.items.map((p) => p.id)).toEqual([101, 103])
    expect(page.nextOffset).toBe(103)
  })

  it('rejects when every detail request fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const offset = mockApi(200, [201, 202], [201, 202])

    await expect(fetchPokemonPage(offset, 2)).rejects.toThrow('404')
  })
})

// Every search test uses the same name list: the module cache keeps the first one.
const ALL_NAMES = ['bulbasaur', 'charmander', 'charmeleon', 'charizard', 'pikachu']

function mockSearchApi() {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.startsWith(`${API_BASE_URL}/pokemon?`)) {
      return Response.json({
        count: ALL_NAMES.length,
        next: null,
        previous: null,
        results: ALL_NAMES.map((name, i) => ({
          name,
          url: `${API_BASE_URL}/pokemon/${i + 1}/`,
        })),
      })
    }
    const id = Number(url.split('/').at(-2))
    return Response.json({ ...pokemonJson(id), name: ALL_NAMES[id - 1] })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('searchPokemonByName', () => {
  it('returns Pokémon whose name contains the query, ignoring case and spaces', async () => {
    mockSearchApi()

    const page = await searchPokemonByName('  CHAR ', 0, 20)

    expect(page.items.map((p) => p.name)).toEqual(['charmander', 'charmeleon', 'charizard'])
    expect(page.total).toBe(3)
    expect(page.hasMore).toBe(false)
  })

  it('pages through the matches', async () => {
    mockSearchApi()

    const first = await searchPokemonByName('char', 0, 2)
    const second = await searchPokemonByName('char', first.nextOffset, 2)

    expect(first.items.map((p) => p.name)).toEqual(['charmander', 'charmeleon'])
    expect(first.hasMore).toBe(true)
    expect(second.items.map((p) => p.name)).toEqual(['charizard'])
    expect(second.hasMore).toBe(false)
  })

  it('returns an empty page and requests no details when nothing matches', async () => {
    const fetchMock = mockSearchApi()

    const page = await searchPokemonByName('zzz', 0, 20)

    expect(page).toEqual({ items: [], total: 0, hasMore: false, nextOffset: 0 })
    const detailCalls = fetchMock.mock.calls.filter(([url]) => !url.includes('?'))
    expect(detailCalls).toHaveLength(0)
  })
})
