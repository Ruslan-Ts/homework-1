import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL, fetchPokemonPage } from './pokeapi'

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
