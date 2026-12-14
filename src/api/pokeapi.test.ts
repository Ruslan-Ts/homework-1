import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  API_BASE_URL,
  fetchPokemonDetails,
  fetchPokemonPage,
  searchPokemonByName,
} from './pokeapi'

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

// Details tests use ids 900+, so the module cache never overlaps with other tests.
const SPECIES_URL = (id: number) => `${API_BASE_URL}/pokemon-species/${id}/`
const CHAIN_URL = `${API_BASE_URL}/evolution-chain/950/`

function detailJson(id: number) {
  return {
    ...pokemonJson(id),
    base_experience: null,
    abilities: [
      { is_hidden: false, slot: 1, ability: { name: 'run-away', url: '' } },
      { is_hidden: true, slot: 3, ability: { name: 'anticipation', url: '' } },
    ],
    species: { name: `pokemon-${id}`, url: SPECIES_URL(id) },
    sprites: {
      front_default: null,
      other: { 'official-artwork': { front_default: `https://art.test/${id}.png`, front_shiny: null } },
    },
  }
}

function speciesJson(id: number) {
  return {
    capture_rate: 45,
    habitat: null,
    generation: { name: 'generation-iv', url: '' },
    genera: [
      { genus: 'Evolutionspokémon', language: { name: 'de', url: '' } },
      { genus: 'Evolution Pokémon', language: { name: 'en', url: '' } },
    ],
    flavor_text_entries: [
      { flavor_text: 'Old\ftext.', language: { name: 'en', url: '' } },
      { flavor_text: 'Its genetic\fmakeup is un\u00ad\nstable.\nIt  evolves.', language: { name: 'en', url: '' } },
      { flavor_text: 'Deutsch.', language: { name: 'de', url: '' } },
    ],
    evolution_chain: { url: CHAIN_URL },
    id,
  }
}

const chainJson = {
  chain: {
    species: { name: 'pokemon-950', url: SPECIES_URL(950) },
    evolves_to: [
      { species: { name: 'pokemon-951', url: SPECIES_URL(951) }, evolves_to: [] },
      { species: { name: 'pokemon-952', url: SPECIES_URL(952) }, evolves_to: [] },
    ],
  },
}

function mockDetailsApi(failing: string[] = []) {
  const fetchMock = vi.fn(async (url: string) => {
    if (failing.some((part) => url.includes(part))) return new Response('Error', { status: 500 })
    const id = Number(url.split('/').at(-2))
    if (url.includes('/pokemon-species/')) return Response.json(speciesJson(id))
    if (url.includes('/evolution-chain/')) return Response.json(chainJson)
    return Response.json(detailJson(id))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function containsNull(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (Array.isArray(value)) return value.some(containsNull)
  if (typeof value === 'object') return Object.values(value).some(containsNull)
  return false
}

describe('fetchPokemonDetails', () => {
  it('maps the Pokémon, species and evolution chain', async () => {
    mockDetailsApi()

    const details = await fetchPokemonDetails(951)

    expect(details.name).toBe('pokemon-951')
    expect(details.abilities).toEqual([
      { name: 'run-away', hidden: false },
      { name: 'anticipation', hidden: true },
    ])
    expect(details.genus).toBe('Evolution Pokémon')
    expect(details.generation).toBe('IV')
    expect(details.captureRate).toBe(45)
    expect(details.evolution).toEqual({
      id: 950,
      name: 'pokemon-950',
      imageUrl: 'https://art.test/950.png',
      evolvesTo: [
        { id: 951, name: 'pokemon-951', imageUrl: 'https://art.test/951.png', evolvesTo: [] },
        { id: 952, name: 'pokemon-952', imageUrl: 'https://art.test/952.png', evolvesTo: [] },
      ],
    })
  })

  it('uses the latest English description without control characters', async () => {
    mockDetailsApi()

    const details = await fetchPokemonDetails(952)

    expect(details.description).toBe('Its genetic makeup is unstable. It evolves.')
  })

  it('leaves out fields that are null in the API instead of keeping null', async () => {
    mockDetailsApi()

    const details = await fetchPokemonDetails(953)

    expect('habitat' in details).toBe(false)
    expect('baseExperience' in details).toBe(false)
    expect('shinyImageUrl' in details).toBe(false)
    expect(containsNull(details)).toBe(false)
  })

  it('keeps the Pokémon when the species request fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockDetailsApi(['/pokemon-species/954/'])

    const details = await fetchPokemonDetails(954)

    expect(details.name).toBe('pokemon-954')
    expect(details.description).toBeUndefined()
    expect(details.evolution).toBeUndefined()
    expect(containsNull(details)).toBe(false)
  })

  it('rejects when the Pokémon request fails', async () => {
    mockDetailsApi(['/pokemon/955/'])

    await expect(fetchPokemonDetails(955)).rejects.toThrow('500')
  })
})
