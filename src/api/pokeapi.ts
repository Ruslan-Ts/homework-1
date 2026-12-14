import type {
  NamedApiResource,
  Pokemon,
  PokemonApiResponse,
  PokemonListResponse,
  PokemonPage,
} from '../types/pokemon'

export const API_BASE_URL = 'https://pokeapi.co/api/v2'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, url: string) {
    super(`PokeAPI request failed: ${status} ${url}`)
    this.name = 'ApiError'
    this.status = status
  }
}

// PokeAPI fair use policy asks clients to cache resources locally.
// Responses are static, so an in-memory cache for the session is enough.
// The cache stores settled data only, so an aborted request is never cached.
const cache = new Map<string, unknown>()

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  if (cache.has(url)) return cache.get(url) as T

  const response = await fetch(url, { signal })
  if (!response.ok) throw new ApiError(response.status, url)

  const data = (await response.json()) as T
  cache.set(url, data)
  return data
}

function toPokemon(data: PokemonApiResponse): Pokemon {
  return {
    id: data.id,
    name: data.name,
    heightM: data.height / 10,
    weightKg: data.weight / 10,
    types: [...data.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    stats: data.stats.map((s) => ({ name: s.stat.name, value: s.base_stat })),
    imageUrl:
      data.sprites.other?.['official-artwork']?.front_default ??
      data.sprites.front_default ??
      null,
  }
}

async function fetchDetails(
  resources: NamedApiResource[],
  signal?: AbortSignal,
): Promise<Pokemon[]> {
  // One failed detail request must not hide the rest of the page.
  const settled = await Promise.allSettled(
    resources.map((item) => getJson<PokemonApiResponse>(item.url, signal)),
  )
  const details: PokemonApiResponse[] = []
  const failures: unknown[] = []
  for (const result of settled) {
    if (result.status === 'fulfilled') details.push(result.value)
    else failures.push(result.reason)
  }

  if (details.length === 0 && failures.length > 0) throw failures[0]
  if (failures.length > 0 && !signal?.aborted) {
    console.warn(`Skipped ${failures.length} Pokémon that failed to load`, failures)
  }

  return details.map(toPokemon)
}

export async function fetchPokemonPage(
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) })
  const list = await getJson<PokemonListResponse>(
    `${API_BASE_URL}/pokemon?${params}`,
    signal,
  )

  const items = await fetchDetails(list.results, signal)

  return {
    items,
    total: list.count,
    hasMore: list.next !== null,
    nextOffset: offset + list.results.length,
  }
}

// PokeAPI has no partial name search, so the full name list (about 1350
// entries, one cached request) is filtered on the client.
const ALL_POKEMON_LIMIT = 100000

export async function searchPokemonByName(
  query: string,
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const needle = query.trim().toLowerCase()
  const params = new URLSearchParams({ limit: String(ALL_POKEMON_LIMIT) })
  const list = await getJson<PokemonListResponse>(
    `${API_BASE_URL}/pokemon?${params}`,
    signal,
  )

  const matches = list.results.filter((item) => item.name.includes(needle))
  const slice = matches.slice(offset, offset + limit)
  const items = slice.length > 0 ? await fetchDetails(slice, signal) : []
  const nextOffset = offset + slice.length

  return {
    items,
    total: matches.length,
    hasMore: nextOffset < matches.length,
    nextOffset,
  }
}
